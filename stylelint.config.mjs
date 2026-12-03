/** Stylelint for the CSS modules (docs/standards.md, Formatting). */
const config = {
  extends: ["stylelint-config-standard", "stylelint-config-recess-order"],
  rules: {
    // CSS modules: `:global(…)` reaches outside the module, `composes` shares a class.
    "selector-pseudo-class-no-unknown": [
      true,
      { ignorePseudoClasses: ["global"] },
    ],
    "property-no-unknown": [true, { ignoreProperties: ["composes"] }],
    // Class names are read from TypeScript as `styles.someName`, so they are camelCase.
    "selector-class-pattern": [
      "^[a-z][a-zA-Z0-9]*$",
      {
        message:
          "Class names are camelCase, as styles.someName reads them (docs/standards.md)",
      },
    ],
    "keyframes-name-pattern": [
      "^[a-z][a-zA-Z0-9]*$",
      { message: "Keyframe names are camelCase, like class names" },
    ],
  },
};

export default config;
