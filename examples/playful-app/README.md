# Moonlight Arcade

A small, keyboard-friendly game showing two custom elements reading and updating
one shared `LEOObject`.

From the repository root, build and preview it locally:

```sh
npm run build:examples
npm run preview:examples
```

Open <http://127.0.0.1:4173/playful-app>. Catching a comet updates the shared
score and message shown in the score panel. Use the controls panel to catch
another comet or reset the same shared model.
