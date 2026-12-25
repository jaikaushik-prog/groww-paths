"""Compatibility entry for the prior engine link. Run the single JS policy and show its fixtures."""
import pathlib, subprocess, sys
base=pathlib.Path(__file__).resolve().parents[1]
if __name__ == '__main__':
    subprocess.run(['node','--input-type=module','-e',
        "import {cases} from './scripts/scenarios.mjs';console.log(JSON.stringify(cases,null,2))"],
        cwd=base,check=True)

