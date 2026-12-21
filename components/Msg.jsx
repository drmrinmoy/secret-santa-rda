// A status line: msg is { text, kind } where kind is '', 'ok' or 'err'.
export default function Msg({ msg, style }) {
  return (
    <p className={'msg' + (msg?.kind ? ' ' + msg.kind : '')} role="status" style={style}>
      {msg?.text || ''}
    </p>
  );
}
