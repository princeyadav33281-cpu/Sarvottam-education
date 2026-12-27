export const Button = (props) => <button className="btn" {...props} />;
export const Card = ({ title, children }) => <section className="card"><h2>{title}</h2>{children}</section>;
export const Field = ({ label, ...props }) => <label className="field">{label}<input required {...props} /></label>;
