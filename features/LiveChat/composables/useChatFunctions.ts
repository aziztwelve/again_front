
export async function getExternalIdClient(): Promise<string> {

    let externalId = localStorage.getItem("externalId")
    if (!externalId) {
        externalId = generateExternalId()
        localStorage.setItem("externalId", externalId)
    }

    return externalId
}

function generateExternalId(): string {
    // Код служит ключом к переписке, поэтому берём криптографический генератор.
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}
