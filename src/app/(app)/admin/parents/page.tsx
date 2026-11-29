import type { Metadata } from "next";
import { PeopleList } from "../people/people-list";

export const metadata: Metadata = { title: "Parents" };

export default async function Page({ searchParams }: PageProps<"/admin/parents">) {
  return <PeopleList section="parents" searchParams={await searchParams} />;
}
