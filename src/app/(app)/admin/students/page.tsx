import type { Metadata } from "next";
import { PeopleList } from "../people/people-list";

export const metadata: Metadata = { title: "Students" };

export default async function Page({ searchParams }: PageProps<"/admin/students">) {
  return <PeopleList section="students" searchParams={await searchParams} />;
}
