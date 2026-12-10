# Mirador
[![Node.js CI](https://github.com/ProjectMirador/mirador/actions/workflows/node.js.yml/badge.svg?branch=main)](https://github.com/ProjectMirador/mirador/actions/workflows/node.js.yml?query=branch%3Amain) [![codecov](https://codecov.io/gh/ProjectMirador/mirador/branch/main/graph/badge.svg)](https://codecov.io/gh/ProjectMirador/mirador)

## For Mirador Users
We recommend installing Mirador using a JavaScript package manager like [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/).

```sh
$ npm install mirador 

# or

$ yarn add mirador
```

If you are interested in integrating Mirador with plugins into your project, we recommend using vite to integrate the es version of the packages. Examples are here:

[https://github.com/ProjectMirador/mirador-integration](https://github.com/ProjectMirador/mirador-integration)

If you want to simply embed Mirador in an HTML page without further customization, include the Mirador UMD build:

```html
<script src="https://unpkg.com/mirador@latest/dist/mirador.min.js"></script>
```

Be aware that `latest` will at some point switch from version 3 to version 4. If you use Mirador via CDN in a production environment, consider pinning Mirador to version 3 to avoid sudden breaking changes:

```html
<script src="https://unpkg.com/mirador@^3/dist/mirador.min.js"></script>
```


More examples of embedding Mirador can be found at [https://github.com/ProjectMirador/mirador/wiki/M3-Embedding-in-Another-Environment#in-an-html-document-with-javascript](https://github.com/ProjectMirador/mirador/wiki/Embedding-in-Another-Environment).

## Adding translations to Mirador
For help with adding a translation, see [src/locales/README.md](src/locales/README.md)

## Running Mirador locally for development

Mirador local development requires [nodejs](https://nodejs.org/en/download/) to be installed.

1. Run `npm install` to install the dependencies.

### Starting the project

```sh
$ npm start
```

Then navigate to [http://127.0.0.1:4444/](http://127.0.0.1:4444/)
### Instantiating Mirador

```javascript
const miradorInstance = Mirador.viewer({
  id: 'mirador', // id selector where Mirador should be instantiated
});
```

The viewer instance exposes `store`, `config`, and `plugins`. Action creators
and selectors are exported by `Mirador` (`Mirador.actions` and `Mirador.selectors`);
they are not properties of the viewer instance.

### Example Action

Add a window:

```javascript
miradorInstance.store.dispatch(Mirador.actions.addWindow({ id: 'window-1' }));
```

To focus a window run:

```javascript
miradorInstance.store.dispatch(Mirador.actions.focusWindow('window-1'));
```

### Check current state and focused window

```javascript
const state = miradorInstance.store.getState();
const focusedWindowId = Mirador.selectors.getFocusedWindowId(state);

console.log(focusedWindowId); // -> 'window-1'
console.log(Mirador.selectors.isFocused(state, { windowId: 'window-1' }))

Calling `addWindow()` automatically focuses the newly created window.

## Running the tests
We use Vitest to run our test suite.

```sh
$ npm test
```

You can see the helpful Vitest UI in your browser by running Vitest with the `--ui` flag. To pass the flag through to npm run the following:

```sh
$ npm test -- --ui
```

You can run Vitest without the additional linting and size checks in our `npm test` command. You can also test a single file:
```sh
$ npx vitest __tests__/integration/tests/sequence-switching.test.js --ui
```

## Linting the project

```sh
$ npm run lint
```
## Image Fallback

Mirador automatically displays a simple fallback placeholder when images fail to load. Customize the fallback image via configuration:

```javascript
const config = {
  fallbackImage: 'https://example.com/custom-fallback.jpg',
};
```

The error message is translatable via the `imageFailedToLoad` translation key. Detailed error information is logged to the console for debugging.

## Debugging

### Local instance

The following browser extensions are useful for debugging a local development instance of Mirador:

 - [React DevTools](https://github.com/facebook/react-devtools)
 - [Redux DevTools](https://github.com/zalmoxisus/redux-devtools-extension)

### Test suite

To debug the test suite, run:

```sh
$ npm run test:debug
```

then spin up a [nodejs inspector client](https://nodejs.org/en/docs/guides/debugging-getting-started/#inspector-clients) and set some breakpoints. See [here](https://www.digitalocean.com/community/tutorials/how-to-debug-node-js-with-the-built-in-debugger-and-chrome-devtools#step-3-%E2%80%94-debugging-node-js-with-chrome-devtools) for a guide to debugging with Chrome DevTools.
