import Image from "next/image";
import type { Project } from "@/content/types";

/** A project's widescreen scene in its opening frame. */
export function ShotPicture({ project, first }: { project: Project; first?: boolean }) {
  return (
    <Image
      className="shot-picture"
      src={project.image.replace(".webp", "-wide.webp")}
      alt={project.imageAlt}
      width={2880}
      height={1620}
      sizes="(orientation: portrait) 280vw, max(200vw, 356vh)"
      quality={90}
      // The next project loads quietly in the background, so its doorway never opens on nothing.
      loading="eager"
      fetchPriority={first ? "high" : "low"}
      style={{ "--cx": project.centre[0], "--cy": project.centre[1] } as React.CSSProperties}
    />
  );
}
