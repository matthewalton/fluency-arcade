import { OperatorMail } from "./OperatorMail";

/** How long account data is kept and how to delete it. */
export function RetentionSection() {
  return (
    <>
      <h2>Keeping and deleting your data</h2>
      <p>
        We keep your account data for as long as your account exists. You can
        delete your account and all its data at any time from the account menu,
        or by emailing <OperatorMail />. When you do, your name is also removed
        from other players&apos; Versus records. Deleted data may stay in our
        database provider&apos;s short-term backups until they are overwritten.
      </p>
    </>
  );
}
