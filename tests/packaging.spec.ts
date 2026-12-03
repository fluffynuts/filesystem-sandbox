import { execFile } from "child_process";
import { promises as fs } from "fs";
import * as os from "os";
import * as path from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(__dirname, "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

async function run(command: string, args: string[], options: { cwd: string }) {
    try {
        return await execFileAsync(command, args, options);
    } catch (e: any) {
        // execFile's own message omits the output, which is where the reason is
        throw new Error(
            `${ command } ${ args.join(" ") } failed (in ${ options.cwd }):\n${ e.stdout }\n${ e.stderr }`
        );
    }
}

// Installs the real packed artifact into a throwaway consumer project, so that
// breakage which only exists in what we publish (wrong dist layout, missing
// runtime dependencies, bad typings) is caught. Unit tests import from src and
// cannot see any of that.
describe(`packaged artifact`, () => {
    let workspace: string;
    let consumer: string;

    beforeAll(async () => {
        workspace = await fs.mkdtemp(path.join(os.tmpdir(), "filesystem-sandbox-packaging-"));
        consumer = path.join(workspace, "consumer");
        await fs.mkdir(consumer);

        await run(process.execPath, ["generate-index.js"], { cwd: repoRoot });
        await run(process.execPath, [tscPath()], { cwd: repoRoot });
        // packed from inside the workspace: npm 6 (node 14) has no --pack-destination
        // and exits non-zero when given it
        const pack = await run(npm, ["pack", "--silent", repoRoot], { cwd: workspace });
        const tarball = path.join(workspace, lastLine(pack.stdout));

        const pkg = require("../package.json");
        await fs.writeFile(
            path.join(consumer, "package.json"),
            JSON.stringify({ name: "consumer", version: "1.0.0", private: true })
        );
        await run(
            npm,
            [
                "install", "--no-audit", "--no-fund",
                tarball,
                `typescript@${pkg.devDependencies.typescript}`,
                `@types/node@${pkg.devDependencies["@types/node"]}`
            ],
            { cwd: consumer }
        );
    }, 300000);

    afterAll(async () => {
        if (workspace) {
            await fs.rm(workspace, { recursive: true, force: true });
        }
    });

    it(`should be loadable and usable from plain javascript`, async () => {
        // Arrange
        await fs.writeFile(
            path.join(consumer, "use.js"),
            `
            const { Sandbox } = require("filesystem-sandbox");
            (async () => {
                const sandbox = await Sandbox.create();
                try {
                    const file = await sandbox.writeFile("hello.txt", "hello");
                    console.log(require("fs").readFileSync(file, "utf8"));
                } finally {
                    await sandbox.destroy();
                }
            })();
            `
        );
        // Act
        const result = await run(process.execPath, ["use.js"], { cwd: consumer });
        // Assert
        expect(result.stdout.trim())
            .toEqual("hello");
    }, 60000);

    it(`should expose typings which compile in a strict typescript consumer`, async () => {
        // Arrange
        await fs.writeFile(
            path.join(consumer, "use.ts"),
            `
            import { Sandbox } from "filesystem-sandbox";
            export async function make(): Promise<string> {
                const sandbox: Sandbox = await Sandbox.create();
                return sandbox.path;
            }
            `
        );
        // Act
        const result = await run(
            process.execPath,
            [
                path.join(consumer, "node_modules", "typescript", "bin", "tsc"),
                "--noEmit", "--strict", "--esModuleInterop", "--skipLibCheck",
                "--moduleResolution", "node", "--target", "ES2018", "--module", "commonjs",
                "use.ts"
            ],
            { cwd: consumer }
        );
        // Assert
        expect(result.stderr)
            .toEqual("");
    }, 60000);
});

function tscPath() {
    return path.join(repoRoot, "node_modules", "typescript", "bin", "tsc");
}

function lastLine(s: string) {
    const lines = s.trim().split(/\r?\n/);
    return lines[lines.length - 1];
}
