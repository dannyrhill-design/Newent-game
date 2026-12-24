/** Stand-in until the real puzzle is here: two buttons, to try out winning and losing. */
export default function open(ctx) {
  const box = Object.assign(document.createElement('div'), { className: 'standin' }), say = (textContent, onclick) => box.append(Object.assign(document.createElement('button'), { textContent, onclick, type: 'button' }));
  say('Win', () => ctx.win()); say('Lose', () => ctx.lose('That was the last attempt.')); ctx.el.append(box); ctx.status({ Attempts: '5 of 5' });
  return { update() {}, pause() {}, close() {} };
}
