export default function Footer({ note }) {
  return (
    <footer className="site-foot">
      {note && <p>{note}</p>}
      <p>© {new Date().getFullYear()} FlatMatch. All rights reserved. Developed by <b>@ShadAnwar</b></p>
    </footer>
  );
}
