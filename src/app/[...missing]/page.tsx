import { notFound } from "next/navigation";

/**
 * Any address without a page. Next's own not-found route can only be left with a full page
 * load, while a page that isn't found keeps the layout and its transitions.
 */
export default function MissingPage() {
  notFound();
}
