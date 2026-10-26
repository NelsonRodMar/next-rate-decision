import { FLAG_SHAPES, type FlagCode } from "@/lib/flags";

function Shapes({ code }: { code: FlagCode }) {
  return FLAG_SHAPES[code].map(({ tag: Tag, attrs }, i) => <Tag key={i} {...attrs} />);
}

export function Flag({ code, className = "" }: { code: FlagCode; className?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden
      className={`h-3.5 w-[21px] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/15 ${className}`}
    >
      <Shapes code={code} />
    </svg>
  );
}

// The same flag for generated images (share images), styled inline rather than with
// classes, with a thin outline so white flags stand out on white.
export function FlagImage({ code, width }: { code: FlagCode; width: number }) {
  const height = (width * 2) / 3;
  return (
    <div
      style={{
        display: "flex",
        width: width + 4,
        height: height + 4,
        border: "2px solid #e4e4e7",
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <svg viewBox="0 0 30 20" width={width} height={height}>
        {FLAG_SHAPES[code].map(({ tag: Tag, attrs }, i) => (
          <Tag key={i} {...attrs} />
        ))}
      </svg>
    </div>
  );
}
