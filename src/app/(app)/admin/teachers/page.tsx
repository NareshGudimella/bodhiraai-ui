import type { Metadata } from "next";
import { PeopleList } from "../people/people-list";

export const metadata: Metadata = { title: "Teachers" };

export default async function Page({ searchParams }: PageProps<"/admin/teachers">) {
  return <PeopleList section="teachers" searchParams={await searchParams} />;
}
