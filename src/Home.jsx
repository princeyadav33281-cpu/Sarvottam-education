import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="hero">
      <img src="./icons/icon-512.png" alt="Sarvottam Coaching Centre logo" />
      <div>
        <h1 lang="sa">असतो मा सद्गमय</h1>
        <p>Lead me from untruth to truth. Students and staff of Sarvottam Coaching Centre can sign in here.</p>
        <Link className="btn" to="/login">Sign in</Link> <Link to="/admission">Apply for admission</Link>
      </div>
    </div>
  );
}
