# BioSort

BioSort is a browser-based waste segregation assistant built with plain HTML, CSS, and JavaScript. It lets users upload or capture a photo of a waste item, uses TensorFlow.js + MobileNet in the browser for image classification, and then suggests:

- the likely item
- whether it is biodegradable, recyclable/non-biodegradable, or hazardous
- the correct bin with color coding
- an estimated decomposition timeline
- a short reason and compost guidance

## Features

- Photo capture or upload from mobile or desktop
- On-device image classification using TensorFlow.js
- Fallback decision tree when the classification is uncertain
- Voice output in English with a stop button
- Local correction-saving with localStorage
- Green streak tracking and weekly report download
- Dark mode toggle
- Responsive mobile-first UI with reduced-motion support

## Run locally

Because the app is fully static, you can run it with any simple local server.

### Option 1: Python

```bash
cd c:/Users/sudar/Desktop/MajorProject/BioSort
python -m http.server 8000
```

Then open:

```text
http://127.0.0.1:8000/
```

### Option 2: VS Code Live Server

Open the project folder in VS Code and use the Live Server extension.

## Notes

- No backend is required.
- No API keys are required.
- Model loading depends on internet access for the CDN assets.
