const express = require('express');
const app = express();
const cors = require('cors');
// IMPORTANTE: Substitua pela sua chave secreta real do Stripe.
const stripe = require('stripe')('sk_test_51S3O1gCXVUgNP42UPalBKeuxhGNPffCjiSRuQJdBny2Q4BBtYrTHklCwaQlvE7LybuSC3paFetp4ZrgQC6PZuQl100ks1rAUl2');

app.use(express.json());
app.use(cors());

// Mapeamento dos planos para os Price IDs do Stripe.
// Crie estes produtos e preços no seu Dashboard Stripe.
const planPriceIds = {
    premium: 'price_1S47hKCXVUgNP42UUqXUWyyY',       // Substitua pelo seu Price ID real do plano Premium
    premium_plus: 'price_1S4QLzCXVUgNP42Uv09aQBxu' // Substitua pelo seu Price ID real do plano Premium+
};

app.post('/create-payment-intent', async (req, res) => {
    const { email, name, planId } = req.body;

    // Procura o Price ID do plano no mapeamento
    const priceId = planPriceIds[planId];

    // Se o plano não for encontrado, retorna um erro
    if (!priceId || !priceId.startsWith('price_')) {
        return res.status(400).send({ error: { message: 'Price ID do plano inválido ou não configurado no servidor.' } });
    }

    try {
        // Busca os detalhes do preço a partir do Price ID para obter o valor
        const price = await stripe.prices.retrieve(priceId);
        const amount = price.unit_amount; // O valor vem em centavos

        // Procura ou cria um cliente no Stripe para associar ao pagamento
        let customer;
        const existingCustomers = await stripe.customers.list({ email: email, limit: 1 });
        if (existingCustomers.data.length > 0) {
            customer = existingCustomers.data[0];
        } else {
            customer = await stripe.customers.create({
                name: name,
                email: email,
            });
        }

        // Cria a intenção de pagamento com o valor obtido do Price ID
        const paymentIntent = await stripe.paymentIntents.create({
            customer: customer.id,
            amount: amount,
            currency: price.currency, // Usa a moeda definida no preço
            automatic_payment_methods: {
                enabled: true,
            },
        });

        // Envia o segredo do cliente de volta para o frontend
        res.send({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error) {
        console.error("Erro no Stripe:", error);
        res.status(500).send({ error: { message: error.message } });
    }
});

app.listen(4242, () => console.log('Servidor rodando na porta 4242'));

