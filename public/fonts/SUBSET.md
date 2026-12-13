# Fonts

## Inter and Poppins

The page body uses the Trilemma Foundation brand fonts: Inter 400 and 600, Poppins 600 and 700. The four
`*-latin-*-normal.woff2` files are the Fontsource latin subsets, unchanged. Both are SIL OFL 1.1; the licences
are in `OFL-Inter.txt` and `OFL-Poppins.txt`.

## Roboto latin subset

Roboto is used by the Foundation header and footer only.


`Roboto-latin-wght.woff2` is a dev-time subset of Roboto 3.015 (variable TTF from
github.com/googlefonts/roboto-classic). The licence is SIL OFL 1.1, kept in `OFL.txt`. The subset is not a runtime dependency.

Made with fontTools (`python -m pip install fonttools brotli` in a scratch venv):

```
python -m fontTools.varLib.instancer Roboto.ttf wdth=100 -o roboto-wdth100.ttf
python -m fontTools.subset roboto-wdth100.ttf --flavor=woff2 --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" --layout-features="kern,liga,calt,ccmp,locl,mark,mkmk,tnum,lnum,pnum" --name-IDs="*" --name-legacy --name-languages="*" --output-file=Roboto-latin-wght.woff2
```

- The weight axis (100 to 900) is kept, so 400 to 700 and the 800 used by labels are unchanged.
- The width axis is pinned to 100; the site never sets `font-stretch`.
- Latin, Latin-1 supplement, and general punctuation only. Other scripts fall back to system fonts.
- Size: 35,728 bytes, down from 488,584 bytes for the full `Roboto.ttf`, which is no longer in the repository.
