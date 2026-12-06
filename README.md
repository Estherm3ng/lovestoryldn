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
next photo. Replay a sample at `http://localhost:8000/heart-preview.html`.

### Add more photos

1. Copy your photos into `asset/`.
2. Add an entry inside `.image-container` in `index.html`, in the order you want:

   ```html
   <span><img src="asset/my-new-photo.jpg" alt="Describe your photo" loading="lazy"></span>
   ```

3. Save and reload the page. The slideshow counts the entries automatically;
   there is no image limit, rotation angle, or JavaScript setting to update.

Photos must be listed in the HTML; copying a file into `asset/` alone does not add
it to the gallery. This remains a static website, with no upload service required.
