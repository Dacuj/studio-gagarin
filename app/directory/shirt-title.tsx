import type { prints } from "./contents";
import s from "./shirt-title.module.css";

type Props = { item: (typeof prints)[number] };

export function ShirtTitle({ item }: Props) {
  return <figcaption lang="en" className={s.title} data-shirt={item.id}>
    <span>{item.split[0]}</span>{" "}<span>{item.split[1]}</span>
  </figcaption>;
}
