# lovestory

finding love in every corner of the world x

## Preview locally

Open `index.html` in a browser, or run this from the repository folder:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000` and refresh after making changes. Press **Ctrl+C**
to stop the server. This previews your local files without deploying the site.

## Photo slideshow

Use **Prev / Next**, the **left / right arrow keys**, or **swipe across the photo**
on a phone. The gallery wraps from the last photo to the first. It displays one
photo at a time, fits the full photo without cropping, and respects reduced-motion
preferences. Layout styles are in `src/style.css`; the photo sits 25px above the
center on both desktop and mobile.

Photos shatter into heart-shaped fragments, scatter, then reassemble into the
next photo. The hearts use the same pink as the buttons.

The website has three source files: `index.html` for the page, `src/index.js` for
the photo list and slideshow, and `src/style.css` for its appearance. Photos,
music, and other assets stay in `asset/`.

### Add more photos

1. Copy your photos into `asset/`.
2. Add its path to `PHOTO_PATHS` at the top of `src/index.js`, in the order you want:

   ```js
   const PHOTO_PATHS = [
       "asset/IMG_2280 2.jpg",
       "asset/my-new-photo.jpg",
       // Add more photo paths here.
   ];
   ```

3. Save and reload the page. The slideshow creates and counts the slides
   automatically; no HTML edits or animation settings need changing.

Photos must be listed in `PHOTO_PATHS`; copying a file into `asset/` alone does not add
it to the gallery. This remains a static website, with no upload service required.
