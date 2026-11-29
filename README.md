# Protlys Website

Standalone public website for Protlys Beverage and Protlys Hub.

- Repository: `protlysbeverage/protlys-website`
- Production branch: `main`
- Production domain: https://protlys.com
- Hosting: Vercel project `protlys-website`
- Current release commit: `22575ef5f072712888c348ea418f5fd1127d5c11` (website v5 plus share-card refresh)
- Website and Hub remain separate projects. The Hub portal links into the real authenticated Hub workflows.

## Local checks

Run the static regression checks with:

```sh
node scripts/check-site.mjs
```

The checks cover JavaScript syntax, internal anchors, route rewrites, Hub deep links, theme/reduced-motion support, and the share-card/support implementations.

## Release notes

The site is deployed to Protlys.com. The Hall of Fame intentionally remains an empty state until a privacy-safe public data source is implemented. The standalone share-card tool uses user-entered figures; members should use Hub's share sheet for live account data.

Product imagery is currently illustrative artwork. Replace it with approved product photography and validated label details before making nutrition claims. Privacy and Terms copy still requires legal review. Browser/device screenshots, Lighthouse and Android physical-device acceptance are not claimed as passed by static checks alone.
