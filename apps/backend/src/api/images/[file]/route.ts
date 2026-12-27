import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { getImagesDir, getPrivateFilesDir } from "../../../utils/file-storage";

/**
 * Serves what the file module saved. Next.js only serves the public files that
 * were there when it was built, so uploaded pictures are served from here.
 */
export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { file } = req.params;
  // The file module's prefix for files that aren't public
  const isPrivate = file.startsWith("private-");
  const notFound = () =>
    res.status(404).json({ type: "not_found", message: "Файл олдсонгүй." });

  if (isPrivate && !req.auth_context?.actor_id) {
    return notFound();
  }

  res.sendFile(
    file,
    {
      root: isPrivate ? getPrivateFilesDir() : getImagesDir(),
      cacheControl: false,
      headers: {
        // Names start with the time of the upload, so a file never changes
        "Cache-Control": isPrivate
          ? "private, no-store"
          : "public, max-age=31536000, immutable",
        // An uploaded SVG or HTML file must not run scripts on this address
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    },
    (error) => {
      if (error && !res.headersSent) notFound();
    }
  );
};
