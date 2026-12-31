#!/bin/sh
# Compilation avec Mono : sh build.sh [sortie.exe]
cd "$(dirname "$0")" && mcs -sdk:4.5 -target:winexe -win32icon:icone.ico -resource:../img/logo-nouveau.png,logo.png -resource:fond.jpg,fond.jpg -r:System.Windows.Forms.dll -r:System.Drawing.dll -codepage:utf8 -out:"${1:-SMHLauncher.exe}" SMHLauncher.cs
