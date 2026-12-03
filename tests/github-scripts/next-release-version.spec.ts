const {
    computeNextVersion,
    parsePublishedVersions
} = require("../../.github/scripts/next-release-version");

describe(`next-release-version`, () => {
    describe(`computeNextVersion`, () => {
        it(`beta should increment the patch of the highest published version`, () => {
            // Arrange
            // Act
            const result = computeNextVersion({
                kind: "beta",
                packageVersion: "1.32.0",
                publishedVersions: [ "1.31.0", "1.32.0" ]
            });
            // Assert
            expect(result)
                .toEqual("1.32.1");
        });

        it(`beta should keep counting up through earlier betas`, () => {
            // Arrange
            // Act
            const result = computeNextVersion({
                kind: "beta",
                packageVersion: "1.32.0",
                publishedVersions: [ "1.32.0", "1.32.1", "1.32.2" ]
            });
            // Assert
            expect(result)
                .toEqual("1.32.3");
        });

        it(`stable should increment the minor and reset the patch`, () => {
            // Arrange
            // Act
            const result = computeNextVersion({
                kind: "stable",
                packageVersion: "1.32.0",
                publishedVersions: [ "1.32.0", "1.32.1" ]
            });
            // Assert
            expect(result)
                .toEqual("1.33.0");
        });

        it(`should compare versions numerically, regardless of order`, () => {
            // Arrange
            // Act
            const result = computeNextVersion({
                kind: "beta",
                packageVersion: "1.9.0",
                publishedVersions: [ "1.10.0", "1.9.0", "1.100.0" ]
            });
            // Assert
            expect(result)
                .toEqual("1.100.1");
        });

        it(`should use package.json when it is ahead of what is published`, () => {
            // Arrange
            // Act
            const result = computeNextVersion({
                kind: "beta",
                packageVersion: "2.0.0",
                publishedVersions: [ "1.32.0" ]
            });
            // Assert
            expect(result)
                .toEqual("2.0.1");
        });

        it(`should ignore pre-release versions`, () => {
            // Arrange
            // Act
            const result = computeNextVersion({
                kind: "stable",
                packageVersion: "1.32.0",
                publishedVersions: [ "1.32.0", "2.0.0-rc.1" ]
            });
            // Assert
            expect(result)
                .toEqual("1.33.0");
        });

        it(`should reject an unknown kind`, () => {
            // Arrange
            // Act
            // Assert
            expect(() => computeNextVersion({
                kind: "gamma",
                packageVersion: "1.0.0",
                publishedVersions: []
            })).toThrow(/unknown release kind 'gamma'/);
        });

        it(`should reject an invalid package version`, () => {
            // Arrange
            // Act
            // Assert
            expect(() => computeNextVersion({
                kind: "beta",
                packageVersion: "banana",
                publishedVersions: []
            })).toThrow(/not a valid semver/);
        });
    });

    describe(`parsePublishedVersions`, () => {
        it(`should parse an array`, () => {
            // Arrange
            // Act
            const result = parsePublishedVersions(`["1.0.0","1.1.0"]`);
            // Assert
            expect(result)
                .toEqual([ "1.0.0", "1.1.0" ]);
        });

        it(`should wrap the bare string npm prints for a single version`, () => {
            // Arrange
            // Act
            const result = parsePublishedVersions(`"1.0.0"`);
            // Assert
            expect(result)
                .toEqual([ "1.0.0" ]);
        });

        it(`should explain unparseable input`, () => {
            // Arrange
            // Act
            // Assert
            expect(() => parsePublishedVersions("npm ERR! 404"))
                .toThrow(/unable to read the published versions/);
        });
    });
});
