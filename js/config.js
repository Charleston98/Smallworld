// Optional network settings. Most groups of friends never need to touch this.
//
// Online play uses WebRTC (peer-to-peer) through the free PeerJS signalling
// server. If somebody is behind a strict firewall / carrier NAT and cannot
// connect, add a TURN relay here, e.g.:
//
// window.SW_CONFIG = {
//   peerOptions: {
//     config: {
//       iceServers: [
//         { urls: 'stun:stun.l.google.com:19302' },
//         { urls: 'turn:YOUR.TURN.HOST:3478', username: 'user', credential: 'pass' },
//       ],
//     },
//   },
// };
window.SW_CONFIG = window.SW_CONFIG || {};
