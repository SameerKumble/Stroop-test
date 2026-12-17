# Stroop Test

A complete Stroop colour-word test built with Vite and vanilla JS. A screenshot of the results is captured automatically when they are displayed.

## Run
```
npm install
npm run dev
```
Open the URL Vite prints (usually http://localhost:5173).

## Build
```
npm run build
```
Output is in `dist/`.

## How it works
- 4 practice trials, then 40 scored trials (half matching, half mismatching).
- Answer with the buttons or keys R, G, B, Y. 5 second timeout per trial.
- Results: accuracy, mean RT per condition, median, errors, Stroop effect, full trial table.
- The results card is captured with html2canvas. Download or copy it from the buttons below the results.
