const { isShippingChange } = require("../../.github/scripts/is-shipping-change");

describe(`is-shipping-change`, () => {
    describe(`changes which do not ship`, () => {
        const notShipping = [
            "tests/io.spec.ts",
            ".github/workflows/release.yml",
            "README.md",
            "docs/notes.md",
            "package-lock.json",
            ".gitignore"
        ];
        for (const file of notShipping) {
            it(`${ file } alone should not ship`, () => {
                // Arrange
                // Act
                const result = isShippingChange([ file ]);
                // Assert
                expect(result)
                    .toBe(false);
            });
        }

        it(`should not ship when there are no changes`, () => {
            // Arrange
            // Act
            const result = isShippingChange([ "", "  " ]);
            // Assert
            expect(result)
                .toBe(false);
        });
    });

    describe(`changes which ship`, () => {
        const shipping = [
            "src/filesystem-sandbox.ts",
            "package.json",
            "tsconfig.json",
            "index.js"
        ];
        for (const file of shipping) {
            it(`${ file } should ship`, () => {
                // Arrange
                // Act
                const result = isShippingChange([ file ]);
                // Assert
                expect(result)
                    .toBe(true);
            });
        }

        it(`should ship when any one changed file ships`, () => {
            // Arrange
            // Act
            const result = isShippingChange([ "README.md", "src/uuid.ts", "tests/x.spec.ts" ]);
            // Assert
            expect(result)
                .toBe(true);
        });
    });
});
