import { notFound } from "next/navigation";
import { prints } from "../../directory/contents";
import { Print } from "../../directory/editions";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return prints.map(({slug}) => ({slug}));
}

async function currentProduct({params}: Props) {
  const {slug} = await params;
  return prints.find(item => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const item = await currentProduct(props);
  return {title: item.name + " / shop"};
}

export default async function Page(props: Props) {
  const item = await currentProduct(props);
  return <Print slug={item.slug} />;
}
