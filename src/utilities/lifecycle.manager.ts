import { CartApiService } from '@api/services/CartApiService';

/**
 * Tracks mutable test resources and manages deterministic teardown.
 * Prevents orphan records from lingering in the shared backend database.
 */
export class LifecycleManager {
  private readonly cartIds = new Set<string>();

  constructor(private readonly cartApi: CartApiService) {}

  /**
   * Registers a cart ID for automated teardown at test completion.
   */
  registerCart(cartId: string): void {
    if (cartId) {
      this.cartIds.add(cartId);
    }
  }

  /**
   * Executes public deletion for all tracked carts.
   * Reports any failure without concealing defects.
   */
  async cleanup(): Promise<{ deleted: number; failed: string[] }> {
    const failed: string[] = [];
    let deleted = 0;

    for (const cartId of this.cartIds) {
      try {
        const resp = await this.cartApi.deleteCart(cartId);
        if (resp.status() === 204 || resp.status() === 404) {
          deleted++;
        } else {
          console.warn(`[Teardown Warning] Cart ${cartId} deletion returned status ${resp.status()}`);
          failed.push(cartId);
        }
      } catch (err) {
        console.error(`[Teardown Error] Failed to delete cart ${cartId}:`, err);
        failed.push(cartId);
      }
    }

    this.cartIds.clear();
    return { deleted, failed };
  }
}
