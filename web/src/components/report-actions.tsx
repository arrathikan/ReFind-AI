import { ArrowRight, HandHeart, Search } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import styles from "./report-actions.module.css";

const actions = {
  lost: {
    title: "I Lost an Item",
    description: "Find your missing belongings.",
    label: "Report Lost Item",
    href: "/report/lost",
    Icon: Search,
  },
  found: {
    title: "I Found an Item",
    description: "Help return something to its owner.",
    label: "Report Found Item",
    href: "/report/found",
    Icon: HandHeart,
  },
};

function ReportActionCard({ kind }: { kind: keyof typeof actions }) {
  const id = useId();
  const { description, href, Icon, label, title } = actions[kind];

  return (
    <Link
      href={href}
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-description`}
      className={`${styles.link} ${styles[kind]}`}
    >
      <article className={styles.card}>
        <span className={styles.icon} aria-hidden="true"><Icon size={38} strokeWidth={1.8} /></span>
        <h2>{title}</h2>
        <p id={`${id}-description`}>{description}</p>
        <span className={styles.action}>
          <span id={`${id}-label`}>{label}</span>
          <ArrowRight size={17} aria-hidden="true" />
        </span>
      </article>
    </Link>
  );
}

export function ReportActions() {
  return (
    <ul role="list" aria-label="Reporting options" className={styles.actions}>
      <li><ReportActionCard kind="lost" /></li>
      <li><ReportActionCard kind="found" /></li>
    </ul>
  );
}
