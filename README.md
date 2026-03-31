# Website Screenshotter

CLI tool for capturing before/after screenshots for website case studies.

Takes a URL, scrolls through the page in 5 steps, and saves viewport screenshots at both desktop and mobile sizes — resized to a consistent 960px wide.

## Setup

```bash
npm install
npx playwright install chromium
```

## Usage

```bash
node index.js <url>
```

You'll be prompted to choose **BEFORE** or **AFTER**, then 10 screenshots are saved automatically.

## Output

```
screenshots/
  example-com/
    before/
      home/
        desktop_01.jpg  ← top of page
        desktop_02.jpg  ← 25%
        desktop_03.jpg  ← 50%
        desktop_04.jpg  ← 75%
        desktop_05.jpg  ← bottom
        mobile_01.jpg … mobile_05.jpg
    after/
      home/
        ...
```

Each page gets its own subfolder derived from the URL path (`/about` → `about/`, `/work/my-project` → `work-my-project/`), so multiple pages of the same site never overwrite each other.

## Specs

| Setting | Value |
|---|---|
| Desktop viewport | 1440 × 900px |
| Mobile viewport | 375 × 812px |
| Output width | 960px (auto height) |
| Format | JPG, quality 90 |
| Screenshots per run | 10 (5 desktop + 5 mobile) |
