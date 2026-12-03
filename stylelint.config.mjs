/** Stylelint for the CSS modules (docs/standards.md, Formatting). */
const config = {
  extends: ["stylelint-config-standard", "stylelint-config-recess-order"],
  rules: {
    // It compares selectors that never match the same element (`.a:hover` before `.b`), so obeying it
    // would move rules away from the class they belong to without fixing anything.
    "no-descending-specificity": null,
    // CSS modules: `:global(…)` reaches outside the module, `composes` shares a class.
    "selector-pseudo-class-no-unknown": [
      true,
      { ignorePseudoClasses: ["global"] },
    ],
    "property-no-unknown": [true, { ignoreProperties: ["composes"] }],
    // Class names are read from TypeScript as `styles.someName`, so they are camelCase; a class picked
    // by a value may end in `_value` (`styles[`difficulty_${level}`]`).
    "selector-class-pattern": [
      "^[a-z][a-zA-Z0-9]*(_[a-z][a-zA-Z0-9]*)?$",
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
