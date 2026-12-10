const fmt = new Intl.NumberFormat('id-ID')

export const rupiah = (n: number) => `${n < 0 ? '-' : ''}Rp${fmt.format(Math.abs(n))}`
