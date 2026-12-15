// Render an SVG to PNG: gjs -m scripts/render-png.js in.svg out.png size
import Rsvg from 'gi://Rsvg?version=2.0';
import Cairo from 'cairo';
import System from 'system';
const [src, dst, size] = ARGV;
const px = Number(size || 512);
const handle = Rsvg.Handle.new_from_file(src);
const surface = new Cairo.ImageSurface(Cairo.Format.ARGB32, px, px);
const cr = new Cairo.Context(surface);
const rect = new Rsvg.Rectangle({x: 0, y: 0, width: px, height: px});
handle.render_document(cr, rect);
surface.writeToPNG(dst);
cr.$dispose();
System.exit(0);
