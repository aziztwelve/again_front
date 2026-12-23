export const getImage = ( path: string, size: 'original' | 'lg' | 'md' | 'sm' = 'lg' ) => {
    const imageDefault = '/img/default.jpg';
    if ( ! path ) {
        return imageDefault;
    }

    // Картинки отдаёт laravel по /api/product/image/lg_{path}. Они НЕ требуют
    // cookie, поэтому берём стабильный API-домен (API_BASE_URL), а не DEV_URI:
    // DEV_URI переведён на same-origin витрины ради first-party guest_token cookie
    // (см. universal-cart), и привязывать к нему картинки незачем.
    const cfg = useRuntimeConfig().public as { API_BASE_URL?: string; DEV_URI?: string };
    const imageBase = cfg.API_BASE_URL ? `${cfg.API_BASE_URL}/api` : (cfg.DEV_URI ?? '');

    return imageBase + `/product/image/${size}_${path}`;
}

/** Размеры фото для srcset: браузер сам берёт подходящий под экран. */
export const getImageSrcset = ( path?: string | null ): string | undefined => path
    ? `${getImage( path, 'md' )} 256w, ${getImage( path, 'lg' )} 512w, ${getImage( path, 'original' )} 1024w`
    : undefined;
