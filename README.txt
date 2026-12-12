ShritiOS 3.0 — Personal Edition
===============================

A fictional operating system built for Shriti by Piyu.
Pure HTML, CSS and JavaScript. No build step, no backend.

1. RUN IT LOCALLY (needed for Studio and file saving)
   Open a terminal in this folder and run one of these:

     npx http-server -p 8080 .
     (or any static server)

   Then open the address it prints, for example http://localhost:8080,
   in Google Chrome.

   Opening index.html directly with file:// shows the OS, but Studio
   cannot copy files or save, because browsers block that on file://.

2. STUDIO (administrator)
   Click "Studio" in the menu bar, then "Connect folder".
   Choose THIS folder (the one containing index.html) and allow write
   access when Chrome asks.

   You can then:
     - rewrite all text, including the boot lines and the letters
     - import photos, videos, music and wallpapers. Files are copied
       into assets/photos, assets/videos, assets/music and
       assets/wallpapers inside this folder, and the relative path is
       stored in the content.
     - set the desktop and lock-screen wallpaper, scale, blur, dim and focus
     - keep notes and messages
     - press "Save to project" to write everything into index.html
       (a copy of the previous index.html goes to backups/)
     - restore any backup from the "Backups & export" tab
     - export a clean published edition (Studio removed)

   Chrome remembers the folder. After reopening the page, press
   "Reconnect" in Studio to restore write permission.

3. WALLPAPERS
   Settings > Wallpaper has seven built-in papers and an "Import photo"
   button. Imported images are copied into assets/wallpapers and become
   part of the content, so they survive a refresh and a restart.
   Separate settings exist for the desktop and the lock screen. On a
   phone, the lock screen uses the lock paper and the home screen uses
   the desktop paper.

4. PUBLISHING TO GITHUB PAGES
   Use "Export published" in Studio. The downloaded index.html has the
   content baked in and no Studio button, CSS or script.
   Commit that file together with assets/, css/ and js/ (or simply keep
   this repository and do not commit changes that use Studio locally).

   All paths are relative, so the site works from any subfolder.

5. CONTENT AND PRIVACY
   Photos, videos and music are only ever written INSIDE this project
   folder. Nothing is uploaded. Original files on your computer are
   read once and copied; they are never modified or deleted.

6. SHORTCUTS
   Ctrl/Cmd + K    Spotlight search
   F3              Window overview
   Esc             Close the front overlay or app
   Ctrl/Cmd + ↑/↓  Window overview

7. EXTRAS
   - Click the ShritiOS word in the menu bar five times.
   - Search "shriti" in Spotlight.
   - Empty the Recycle Bin, then play Snake.
