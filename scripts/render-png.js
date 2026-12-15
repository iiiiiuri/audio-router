// SPDX-License-Identifier: GPL-2.0-or-later
// Render an SVG to PNG: gjs -m scripts/render-png.js in.svg out.png WIDTH [HEIGHT]
import Rsvg from 'gi://Rsvg?version=2.0';
import Cairo from 'cairo';
import System from 'system';

const [src, dst, w, h] = ARGV;
const width = Number(w || 512);
const height = Number(h || width);
const handle = Rsvg.Handle.new_from_file(src);
const surface = new Cairo.ImageSurface(Cairo.Format.ARGB32, width, height);
const cr = new Cairo.Context(surface);
handle.render_document(cr, new Rsvg.Rectangle({x: 0, y: 0, width, height}));
surface.writeToPNG(dst);
cr.$dispose();
System.exit(0);
