#!/bin/bash
# Collects the public files into _site and fills in the site address.
set -e
rm -rf _site && mkdir _site
cp -r index.html app.js report.js config.js prices.json history.json icon.svg icon-180.png og.png data fonts lib logos _site/
sed -i "s#__BASE__#${BASE%/}#g" _site/index.html
