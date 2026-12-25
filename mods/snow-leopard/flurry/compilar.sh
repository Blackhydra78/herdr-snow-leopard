#!/bin/sh
# Vuelve a armar el programa flurry (hace falta clang, de las Command Line Tools).
cd "$(dirname "$0")" && clang -O2 -fobjc-arc -fcommon -w -ISource -DGL_SILENCE_DEPRECATION pantalla.m -x c -std=gnu99 Source/Gl_saver.c Source/Particle.c Source/Smoke.c Source/Spark.c Source/Star.c Source/Std.c Source/Texture.c -framework Cocoa -framework OpenGL -framework Carbon -o flurry
