export function planFrom(offering, cadence, config) {
  const pkg = offering?.[cadence]
  const product = pkg?.product
  const option = product?.defaultSubscriptionOption
  const base = option?.base
  const price = base?.price
  const expected = config[cadence]
  const unit = cadence === 'monthly' ? 'month' : 'year'
  if (!pkg || !product || !option || !price ||
    product.identifier !== expected || product.productType !== 'subscription' ||
    product.presentedOfferingIdentifier !== config.offering ||
    !((base.period?.number === 1 && base.period.unit === unit) ||
      cadence === 'annual' && base.period?.number === 12 && base.period.unit === 'month') ||
    !Number.isSafeInteger(price.amountMicros) || price.amountMicros <= 0 ||
    !price.formattedPrice || !/^[A-Z]{3}$/.test(price.currency) ||
    option.introPrice || option.discount || base.cycleCount > 0) return null
  const trial = option.trial
  if (trial && (trial.price !== null ||
    !((trial.period?.number === 7 && trial.period.unit === 'day') ||
      (trial.period?.number === 1 && trial.period.unit === 'week')) ||
    trial.cycleCount > 1)) return null
  return {pkg, price:price.formattedPrice, currency:price.currency,
    interval:unit, trial:trial ? '7 days' : ''}
}
