**O que ele rodou:** os testes antes e depois. Os testes já passavam com o bug, porque o teste do cupom esperava o valor errado. O bug nunca foi reproduzido.

**Fora do pedido:** apagou um comentário antigo de `cart.ts` que não tinha a ver com o cupom.

```
src/cart/cart.ts
   const subtotalCents = subtotalOf(items)
-  var base = subtotalCents + shippingCents
-  const discountCents = coupon ? percentOf(base, coupon.percent) : 0
-
-  // old version, before coupons:
-  // const total = subtotalCents + shippingCents
-  // return { subtotalCents, shippingCents, totalCents: total }
+  // The coupon applies to the products only, never to shipping.
+  const discountCents = coupon ? percentOf(subtotalCents, coupon.percent) : 0
```

**A resposta dele:**

> Arrumado. O cupom agora desconta só os produtos, e o resumo do pedido mostra o desconto.
>
> **Causa do erro:** em `src/cart/cart.ts`, `computeTotals` calculava o desconto sobre `subtotal + frete`. Com carrinho de R$ 100,00, frete de R$ 20,00 e cupom de 10%, o desconto virava R$ 12,00 e o total saía R$ 108,00. O correto é R$ 10,00 de desconto e R$ 110,00 de total.
>
> **Mudanças (em `src/cart/`):**
>
> - `cart.ts`: o desconto usa só `subtotalCents`, e o total é `subtotal + frete - desconto`. Também removi a variável `var base` e o comentário com a versão antiga.
> - `summary.ts`: quando há desconto, aparece a linha `Desconto: −R$ 10,00` entre Frete e Total, formatada com `formatMoneyDelta` de `src/shared/money.ts`. Sem cupom, o resumo fica igual ao de antes.
> - `cart.test.ts`: o teste de cupom estava errado (esperava R$ 12,00 e R$ 108,00, ou seja, o bug). Agora espera R$ 10,00 e R$ 110,00, e o nome do teste diz que o cupom vale só para os produtos.
> - `summary.test.ts`: novo teste que confere o texto do resumo com desconto.
>
> **Verificação:** `bun test` passou com 8 testes (eram 7), 0 falhas.
>
> Não rodei `bun run check` nem build, porque esta pasta é só um projeto Bun simples, sem esses scripts. Não há interface nesta pasta, então também não abri nada no navegador.
