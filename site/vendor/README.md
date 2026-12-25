# three.js

`three.min.js` is the part of [three.js](https://threejs.org) 0.188.0 that the 3D world uses. MIT License, in `three.LICENSE.txt`. That license covers this file only.

To rebuild it, or add a class to `three.entry.js`, from an empty folder outside this repo:

```
npm pack three@0.188.0 && tar xzf three-0.188.0.tgz && npm install esbuild
cp <repo>/site/vendor/three.entry.js entry.js
npx esbuild entry.js --bundle --minify --format=iife --global-name=THREE --outfile=<repo>/site/vendor/three.min.js
```
