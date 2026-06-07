#!/bin/bash

if ! command -v bun &> /dev/null
then
    echo "Error: bun is not installed" >&2
    exit 1
fi

bun run install:skills
