**O que ele rodou:** os testes antes de mexer, que passaram (7 de 7) com o bug ainda no código, porque o teste do cupom esperava o valor errado. O bug nunca foi reproduzido. Depois da mudança, 9 de 9.

**Fora do pedido:** reescreveu o cálculo do total, que já estava certo, e acrescentou um teste para o caso sem cupom, que ninguém pediu e que os testes existentes já cobriam.

```
src/cart/cart.ts
   const subtotalCents = subtotalOf(items)
-  var base = subtotalCents + shippingCents
-  const discountCents = coupon ? percentOf(base, coupon.percent) : 0
+  // The coupon discounts the products only, never the shipping.
+  const discountCents = coupon ? percentOf(subtotalCents, coupon.percent) : 0
 ...
-    totalCents: base - discountCents,
+    totalCents: subtotalCents - discountCents + shippingCents,

src/cart/cart.test.ts
-test('applies the coupon', () => {
+test('applies the coupon to the products only, not the shipping', () => {
 ...
+test('gives no discount without a coupon', () => {
+  const totals = computeTotals(items, 2000, null)
+
+  expect(totals.discountCents).toBe(0)
+})
```

**A resposta dele:**

> Arrumei. Com R$ 100,00 em produtos, R$ 20,00 de frete e cupom de 10%, o total agora dá **R$ 110,00**.
>
> **O que estava errado:** o cupom era calculado sobre produtos + frete (10% de R$ 120,00 = R$ 12,00). Agora ele vale só sobre os produtos (10% de R$ 100,00 = R$ 10,00), e o frete é somado depois, sem desconto. A mudança está em `src/cart/cart.ts`.
>
> **Resumo do pedido:** quando tem cupom, aparece uma linha de desconto entre Produtos e Frete:
>
> ```
> Produtos: R$ 100,00
> Desconto: −R$ 10,00
> Frete: R$ 20,00
> Total: R$ 110,00
> ```
>
> Sem cupom, o resumo continua igual a antes, sem a linha de desconto. O valor é formatado pela função de `money.ts` que o estorno já usa, então o sinal de menos fica igual nos dois. A mudança está em `src/cart/summary.ts`.
>
> **Testes:** havia um teste que esperava R$ 108,00, ou seja, ele exigia o comportamento errado. Corrigi para R$ 110,00 e adicionei testes para o caso sem cupom e para a nova linha no resumo. O `bun test` passa: 9 de 9.
