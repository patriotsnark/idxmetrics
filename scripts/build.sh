#!/bin/bash
# Collects the public files into _site and fills in the site address.
set -e
rm -rf _site && mkdir _site
cp -r index.html app.js report.js config.js prices.json history.json icon.svg icon-180.png og.png data fonts lib logos _site/
sed -i "s#__BASE__#${BASE%/}#g" _site/index.html
# A new address for changed files, so readers get the new version at once instead of a saved copy.
VER=$(cat app.js report.js config.js data/*.js | sha256sum | cut -c1-10)
sed -i "s#__VER__#$VER#g" _site/index.html
