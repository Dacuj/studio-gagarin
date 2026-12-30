import { Notes } from "../../directory/editions";
import { interviews } from "../../directory/contents";
export const viewport = { themeColor: "#08080b" };
export const metadata = { title: interviews[0].title + " / blank generation" };
export default function Page() { return <Notes index={0} />; }
