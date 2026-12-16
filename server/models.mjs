export function readModels(env) {
  const models = ['FREE','PAID'].map(tier => ({
    id: env[`OPENROUTER_${tier}_MODEL`]?.trim(),
    name: env[`OPENROUTER_${tier}_LABEL`]?.trim(),
    price: tier === 'FREE' ? 'Free' : 'Paid',
  }));
  if (models.some(({id,name}) => !id || !/^[a-z\d._-]+\/[a-z\d._:-]+$/i.test(id) || !name || name.length > 80)
    || !models[0].id.endsWith(':free') || models[1].id.includes(':') || models[0].id === models[1].id) {
    throw Error('Invalid OpenRouter model configuration; check the model IDs and labels in .env.example.');
  }
  return models;
}
