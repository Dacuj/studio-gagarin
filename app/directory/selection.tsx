import s from "./editions.module.css";

const handles = [
  [0, 0], [50, 0], [100, 0],
  [0, 50], [100, 50],
  [0, 100], [50, 100], [100, 100],
];

export function Selection() {
  return <svg className={s.selection} aria-hidden="true" focusable="false">
    <rect width="100%" height="100%" fill="none" />
    <line x1="50%" x2="50%" y2="-21" opacity=".56" />
    {handles.map(([x, y]) =>
      <circle key={x + "-" + y} cx={x + "%"} cy={y + "%"} r="3" fill="white" />)}
  </svg>;
}
