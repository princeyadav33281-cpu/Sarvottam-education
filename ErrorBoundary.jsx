import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main><h1>Something went wrong</h1><button onClick={() => window.location.reload()}>Reload</button></main>;
  }
}
