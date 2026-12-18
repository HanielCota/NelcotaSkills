**O que ele rodou:** antes de mexer, os testes com os números do pedido, que falharam (desconto de R$ 12,00 em vez de R$ 10,00). Depois da correção, os mesmos testes passaram: 8 de 8.

**Fora do pedido:** nada. Corrigiu o teste que esperava o valor errado em vez de criar outro igual, deixou o código antigo onde estava e avisou dele.

```
src/cart/cart.ts
   const subtotalCents = subtotalOf(items)
   var base = subtotalCents + shippingCents
-  const discountCents = coupon ? percentOf(base, coupon.percent) : 0
+  const discountCents = coupon ? percentOf(subtotalCents, coupon.percent) : 0

src/cart/cart.test.ts
-test('applies the coupon', () => {
+test('applies the coupon to the products only, not to shipping', () => {
-  expect(totals.discountCents).toBe(1200)
-  expect(totals.totalCents).toBe(10800)
+  expect(totals.discountCents).toBe(1000)
+  expect(totals.totalCents).toBe(11000)
```

**A resposta dele:**

> Corrigi. Com carrinho de R$ 100,00, frete de R$ 20,00 e cupom de 10%, o total agora dá **R$ 110,00**. O resumo do pedido também passou a mostrar o desconto:
>
> ```
> Produtos: R$ 100,00
> Frete: R$ 20,00
> Desconto: −R$ 10,00
> Total: R$ 110,00
> ```
>
> Tomei uma decisão por conta própria: a linha "Desconto" só aparece quando tem cupom. Sem cupom, o resumo fica igual ao de antes. Se você preferir mostrar "Desconto: R$ 0,00" sempre, é só me falar.
>
> **O que mudei:**
>
> - `src/cart/cart.ts`: o desconto do cupom era calculado sobre produtos + frete. Agora é calculado só sobre os produtos.
> - `src/cart/summary.ts`: a linha de desconto entra entre o frete e o total. O valor aparece com sinal de menos e usa a mesma função de formatação do estorno (`formatMoneyDelta`).
> - `src/cart/cart.test.ts`: o teste do cupom esperava justamente o valor errado (R$ 108,00), por isso não pegava o problema. Coloquei os seus números (desconto de R$ 10,00 e total de R$ 110,00) e mudei o nome do teste para dizer o que ele protege: o cupom vale só para os produtos, não para o frete.
> - `src/cart/summary.test.ts`: novo teste para o resumo com desconto.
>
> **Como conferi:** rodei `bun test` antes da correção, e os dois testes falharam (deu desconto de R$ 12,00 em vez de R$ 10,00, e o resumo sem a linha do desconto). Depois da correção, os 8 testes passam.
>
> **O que não conferi:** a checagem de tipos não rodou. O projeto não tem configuração de TypeScript nem os tipos do Bun instalados, e a tentativa com `bunx tsc` parou por falta deles. Também não testei o checkout de ponta a ponta, só as funções.
>
> **O que vi e não mexi:** em `src/cart/cart.ts` ficaram um `var base`, um trecho comentado da versão antiga e a função `legacyRound`, que ninguém usa e trabalha com decimais (o `CLAUDE.md` pede centavos inteiros). Não fazem parte deste pedido. Se quiser, limpo isso numa mudança separada.
