import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Language = 'en' | 'fr';

const LANGUAGE_STORAGE_KEY = 'komse_language';

const frenchTranslations: Record<string, string> = {
  English: 'Anglais',
  Français: 'Français',
  'Free Delivery in France for orders over': 'Livraison gratuite en France à partir de',
  'EST. 2012': 'Depuis 2012',
  'FROM SIERRA LEONE TO THE WORLD': 'De la Sierra Leone au monde',
  'WHERE': 'Là où',
  'SIERRA LEONEAN': 'la Sierra Leone',
  'HERITAGE': 'tradition',
  'MEETS': 'rencontre',
  'CONTEMPORARY': 'le design',
  'DESIGN.': 'contemporain.',
  'WHERE SIERRA LEONEAN HERITAGE MEETS CONTEMPORARY DESIGN.':
    'Là où le patrimoine sierra-léonais rencontre le design contemporain.',
  'An international clothing and lifestyle brand created to bring Sierra Leonean culture to the world through authentic, comfortable streetwear.':
    'Une marque internationale de vêtements et d’art de vivre qui fait découvrir la culture sierra-léonaise au monde grâce à un streetwear authentique et confortable.',
  'GET IN TOUCH': 'Nous contacter',
  'BROWSE SHOP': 'Découvrir la boutique',
  'Wear Your Identity. Represent Your Culture.': 'Affirmez votre identité. Représentez votre culture.',
  'WEAR YOUR IDENTITY. REPRESENT YOUR CULTURE.': 'AFFIRMEZ VOTRE IDENTITÉ. REPRÉSENTEZ VOTRE CULTURE.',
  'Rating:': 'Note :',
  'Text:': 'Texte :',
  'Premium Quality': 'Qualité premium',
  'Finest materials': 'Matériaux de premier choix',
  'Secure Payments': 'Paiements sécurisés',
  '100% safe & secure': '100 % sûr et sécurisé',
  'Worldwide Shipping': 'Livraison internationale',
  'Fast & reliable delivery': 'Livraison rapide et fiable',
  'Made with Pride': 'Créé avec fierté',
  'Sierra Leonean owned': 'Une marque sierra-léonaise',
  'SHOP BY': 'Nos',
  COLLECTIONS: 'collections',
  'VIEW ALL COLLECTIONS': 'Voir toutes les collections',
  Collection: 'Collection',
  'BEST': 'Meilleures',
  SELLERS: 'ventes',
  'VIEW ALL PRODUCTS': 'Voir tous les produits',
  'Add to Wishlist': 'Ajouter aux favoris',
  New: 'Nouveau',
  'Best Seller': 'Meilleure vente',
  'On Demand Only': 'Sur commande uniquement',
  'Currently unavailable': 'Actuellement indisponible',
  'In stock': 'En stock',
  'Made on request': 'Fabriqué sur demande',
  'Quick Add to Cart': 'Ajouter rapidement au panier',
  'Request on demand': 'Demander sur commande',
  'Official Store': 'Boutique officielle',
  'ALL CULTURAL COLLECTIONS': 'Toutes les collections culturelles',
  'Explore our custom Designs, heavyweight Jeans, Lightweight Jersey, and tailored jackets inspired by Sierra Leonean heritage.':
    'Découvrez nos créations personnalisées, nos jeans robustes, nos maillots légers et nos vestes inspirés du patrimoine sierra-léonais.',
  'All': 'Tout',
  'Jersey T-Shirts': 'Maillots et tee-shirts',
  Shirts: 'Chemises',
  Sweaters: 'Pulls',
  Jackets: 'Vestes',
  Overalls: 'Salopettes',
  Caps: 'Casquettes',
  Accessories: 'Accessoires',
  'KOMSE Logo': 'Logo KOMSE',
  'Account': 'Compte',
  'KOMSE DESIGN Sierra Leonean Heritage Contemporary Fashion':
    'KOMSE DESIGN, mode contemporaine inspirée du patrimoine sierra-léonais',
  'This promo code is not valid.': 'Ce code promotionnel n’est pas valide.',
  'YOUR SHOPPING BAG': 'VOTRE PANIER',
  'Shipping to': 'Livraison vers',
  'Free delivery applies in France only.': 'La livraison gratuite s’applique uniquement en France.',
  Add: 'Ajoutez',
  'more for FREE delivery in France!': 'de plus pour bénéficier de la livraison gratuite en France !',
  'You unlocked FREE delivery in France!': 'Vous bénéficiez de la livraison gratuite en France !',
  Discount: 'Remise',
  FREE: 'GRATUIT',
  'SAVED WISHLIST': 'LISTE DE FAVORIS',
  'Try searching for "Cap" or "T-Shirt".': 'Essayez de rechercher « casquette » ou « tee-shirt ».',
  Unavailable: 'Indisponible',
  'Where do you ship from and how long does delivery take?':
    'D’où expédiez-vous les commandes et quels sont les délais de livraison ?',
  'All orders ship from our studio in Montigny-lès-Metz, France. Delivery usually takes 2–4 business days within France, 3–7 within Europe and 5–12 to Africa and the rest of the world. Shipping costs €7.50 in France (free on orders of €100 or more), €15 to Europe, €25 to Africa and €30 elsewhere. You receive a tracking number as soon as your order ships.':
    'Toutes les commandes partent de notre atelier à Montigny-lès-Metz, en France. La livraison prend généralement 2 à 4 jours ouvrés en France, 3 à 7 jours en Europe et 5 à 12 jours en Afrique et dans le reste du monde. Les frais sont de 7,50 € en France (gratuits dès 100 € d’achat), 15 € en Europe, 25 € en Afrique et 30 € ailleurs. Un numéro de suivi vous est envoyé dès l’expédition.',
  'How are KOMSE garments crafted?': 'Comment sont fabriqués les vêtements KOMSE ?',
  'We craft our streetwear from premium heavyweight fabrics. Every embroidered piece features authentic Sierra Leonean cultural iconography, stitched with high-density threads built to last. Fabric details are listed on each product page.':
    'Nos vêtements streetwear sont confectionnés dans des tissus épais de qualité supérieure. Chaque pièce brodée arbore des motifs culturels sierra-léonais authentiques, réalisés avec des fils haute densité conçus pour durer. Les détails des tissus figurent sur chaque fiche produit.',
  'How do KOMSE clothes fit? Should I order my normal size?':
    'Comment taillent les vêtements KOMSE ? Dois-je choisir ma taille habituelle ?',
  'Our hoodies, jackets, and t-shirts are designed with a modern relaxed/oversized European street silhouette. If you prefer a tailored fit, we recommend selecting one size down. Check our full size guide on any product page for exact measurements in cm and inches.':
    'Nos sweats, vestes et tee-shirts adoptent une coupe streetwear européenne moderne, décontractée et ample. Pour une coupe plus ajustée, nous vous conseillons de choisir une taille en dessous. Consultez le guide des tailles sur chaque fiche produit pour connaître les mesures exactes en cm et en pouces.',
  'What is your return and exchange policy?': 'Quelle est votre politique de retour et d’échange ?',
  'You can return any unworn item with its tags within 14 days of delivery for a full refund, as provided by EU consumer law. Contact support@komsedesign.com with your order number to start a return. Made-to-order and personalised items cannot be returned unless faulty.':
    'Conformément au droit européen, vous pouvez retourner tout article non porté et muni de ses étiquettes dans les 14 jours suivant sa livraison pour obtenir un remboursement intégral. Pour commencer un retour, contactez support@komsedesign.com en indiquant votre numéro de commande. Les articles fabriqués sur commande ou personnalisés ne peuvent être retournés que s’ils sont défectueux.',
  'Will I have to pay import duties or customs taxes?':
    'Devrai-je payer des droits d’importation ou des frais de douane ?',
  'All European Union orders include all taxes and VAT. For international orders (USA, UK, West Africa), duties are calculated at checkout where available, or handled directly with express customs clearance so there are no unexpected surprises upon delivery.':
    'Toutes les commandes dans l’Union européenne incluent les taxes et la TVA. Pour les commandes internationales (États-Unis, Royaume-Uni, Afrique de l’Ouest), les droits sont calculés au paiement lorsque cette option est disponible, ou pris en charge directement grâce au dédouanement express afin d’éviter les frais imprévus à la livraison.',
  'Sizing & Fits': 'Tailles et coupes',
  'Where do you ship from and what are the delivery timelines?':
    'D’où expédiez-vous les commandes et quels sont les délais de livraison ?',
  'All orders ship from our studio in Montigny-lès-Metz, France. Delivery usually takes 2-4 business days within France, 3-7 within Europe and 5-12 to Africa and the rest of the world. Shipping costs €7.50 in France (free on orders of €100 or more), €15 to Europe, €25 to Africa and €30 elsewhere.':
    'Toutes les commandes partent de notre atelier à Montigny-lès-Metz, en France. La livraison prend généralement 2 à 4 jours ouvrés en France, 3 à 7 jours en Europe et 5 à 12 jours en Afrique et dans le reste du monde. Les frais sont de 7,50 € en France (gratuits dès 100 € d’achat), 15 € en Europe, 25 € en Afrique et 30 € ailleurs.',
  'How do KOMSE garments fit? Are they unisex?':
    'Comment taillent les vêtements KOMSE ? Sont-ils unisexes ?',
  'All KOMSE apparel—including our heavyweight tees, signature hoodies, and tailored jackets—are crafted with a modern, relaxed European unisex fit. If you prefer a tailored fit, select your true size. For a broader, streetwear oversized silhouette, we recommend sizing up.':
    'Tous les vêtements KOMSE — tee-shirts épais, sweats signature et vestes ajustées — présentent une coupe unisexe européenne moderne et décontractée. Pour une coupe ajustée, choisissez votre taille habituelle. Pour une silhouette streetwear plus ample, nous conseillons de prendre une taille au-dessus.',
  'How does custom ordering work?': 'Comment fonctionne une commande personnalisée ?',
  'Our Custom Design feature allows you to personalize T-shirts, Hoodies, Jackets, or Caps. You select the base color, enter custom embroidered text or upload high-resolution artwork, and select placement (Chest, Sleeve, Back, or Collar).':
    'La création personnalisée vous permet de personnaliser des tee-shirts, sweats, vestes ou casquettes. Choisissez la couleur de base, saisissez le texte à broder ou importez un visuel haute résolution, puis sélectionnez son emplacement (poitrine, manche, dos ou col).',
  'Are customs duties or taxes included for international deliveries?':
    'Les droits de douane ou taxes sont-ils inclus pour les livraisons internationales ?',
  'Duties and taxes are pre-calculated and included for European Union orders. For deliveries to Sierra Leone, the US, and other international destinations, local import customs duties may apply depending on your nation’s import regulations.':
    'Les droits et taxes sont calculés à l’avance et inclus pour les commandes dans l’Union européenne. Pour les livraisons en Sierra Leone, aux États-Unis et dans d’autres destinations internationales, des droits d’importation locaux peuvent s’appliquer selon la réglementation du pays.',
  'Sort by:': 'Trier par :',
  Featured: 'En vedette',
  'Price: Low to High': 'Prix croissant',
  'Price: High to Low': 'Prix décroissant',
  'Sorry, we are currently working on products for this category. Please check back soon.':
    'Nous préparons actuellement les produits de cette catégorie. Revenez bientôt.',
  'Help Center & Guidance': 'Centre d’aide et conseils',
  'NEED HELP & INFORMATION?': 'Besoin d’aide ou d’informations ?',
  'FREQUENTLY ASKED QUESTIONS': 'Questions fréquentes',
  'Everything you need to know about KOMSE DESIGN craftsmanship, shipping timelines, sizing, and care guides.':
    'Tout savoir sur le savoir-faire KOMSE DESIGN, les délais de livraison, les tailles et l’entretien.',
  'Everything you need to know about KOMSE DESIGN shipping, tailoring, sizing, and policies.':
    'Tout savoir sur la livraison, les coupes, les tailles et les politiques de KOMSE DESIGN.',
  'All Questions': 'Toutes les questions',
  'Shipping & Delivery': 'Livraison',
  'Craft & Materials': 'Fabrication et matières',
  'Sizing & Fit': 'Tailles et coupe',
  'Returns & Exchanges': 'Retours et échanges',
  'STILL HAVE QUESTIONS?': 'Encore des questions ?',
  'Our customer support team replies within 24 hours.':
    'Notre service client vous répond sous 24 heures.',
  'Get in Touch': 'Nous contacter',
  'JOIN THE': 'Rejoignez la',
  'KOMSE FAMILY': 'famille KOMSE',
  'Get updates on new collections, cultural releases, and exclusive member offers.':
    'Recevez nos actualités sur les collections, les créations culturelles et les offres réservées aux membres.',
  'Your email address': 'Votre adresse e-mail',
  SUBSCRIBE: 'S’abonner',
  'Welcome to the family! Check your inbox for 10% off.':
    'Bienvenue dans la famille ! Consultez votre boîte mail pour profiter de 10 % de réduction.',
  'Follow Us': 'Suivez-nous',
  'Free Shipping': 'Livraison gratuite',
  'In France on orders over €100': 'En France dès 100 € d’achat',
  'Easy Returns': 'Retours faciles',
  '14-day returns': 'Retours sous 14 jours',
  'Secure Payment': 'Paiement sécurisé',
  'Protected by Stripe': 'Protégé par Stripe',
  'Customer Support': 'Service client',
  "We're here to help": 'Nous sommes là pour vous aider',
  'KOMSE DESIGN is an international Sierra Leonean clothing and lifestyle brand founded in 2012. Our mission is to bring Sierra Leonean culture to the world through fashion.':
    'KOMSE DESIGN est une marque sierra-léonaise internationale de vêtements et d’art de vivre, fondée en 2012. Notre mission est de faire découvrir la culture sierra-léonaise au monde par la mode.',
  SHOP: 'Boutique',
  'All Products': 'Tous les produits',
  'T-Shirts': 'Tee-shirts',
  Hoodies: 'Sweats',
  'CUSTOMER CARE': 'Service client',
  'Returns & Refunds': 'Retours et remboursements',
  'Size Guide': 'Guide des tailles',
  'Custom Orders': 'Commandes personnalisées',
  'FAQ & Help Center': 'FAQ et centre d’aide',
  'Contact Us': 'Nous contacter',
  COMPANY: 'Entreprise',
  'About Us': 'À propos',
  FAQ: 'FAQ',
  'Privacy Policy': 'Politique de confidentialité',
  'Terms & Conditions': 'Conditions générales',
  'PAYMENT METHODS': 'Moyens de paiement',
  'Secure payments powered by Stripe': 'Paiements sécurisés par Stripe',
  '© 2026 KOMSE DESIGN. All rights reserved.': '© 2026 KOMSE DESIGN. Tous droits réservés.',
  'Toggle Menu': 'Ouvrir le menu',
  Search: 'Rechercher',
  Wishlist: 'Favoris',
  Cart: 'Panier',
  'Sign In / Account': 'Connexion / Compte',
  Home: 'Accueil',
  Shop: 'Boutique',
  Contact: 'Contact',
  'Account & Orders': 'Compte et commandes',
  'Secure checkout powered by Stripe': 'Paiement sécurisé par Stripe',
  'Secure Checkout': 'Paiement sécurisé',
  'SECURE CHECKOUT': 'Paiement sécurisé',
  '1. Shipping Address': '1. Adresse de livraison',
  '2. Payment Method': '2. Mode de paiement',
  'First Name': 'Prénom',
  'Last Name': 'Nom',
  'Email Address': 'Adresse e-mail',
  'Street Address': 'Adresse',
  City: 'Ville',
  'Postal Code': 'Code postal',
  'Country / Region': 'Pays / Région',
  'Phone Number': 'Téléphone',
  'Country dialing code': 'Indicatif téléphonique',
  'Payment Method': 'Mode de paiement',
  'Pay by card, PayPal, or Apple Pay when available for your device and location. Payment details are entered securely on Stripe and never stored by KOMSE DESIGN.':
    'Payez par carte, PayPal ou Apple Pay selon les options disponibles dans votre région. Les informations de paiement sont saisies sur Stripe et ne sont jamais conservées par KOMSE DESIGN.',
  'Order Summary': 'Récapitulatif de commande',
  Subtotal: 'Sous-total',
  Shipping: 'Livraison',
  'Total Due': 'Total à payer',
  'Total Amount:': 'Montant total :',
  'Charged in euros: €': 'Facturé en euros : €',
  'Converted prices are estimates.': 'Les prix convertis sont indicatifs.',
  'PAY': 'PAYER',
  'Card, PayPal, and Apple Pay availability is determined by Stripe':
    'La disponibilité de la carte, PayPal et Apple Pay dépend de Stripe.',
  'Please sign in before starting checkout.': 'Veuillez vous connecter avant de payer.',
  'Your bag is empty': 'Votre panier est vide',
  'Explore our Sierra Leonean heritage collections and add items to your cart.':
    'Découvrez nos collections inspirées du patrimoine sierra-léonais et ajoutez des articles à votre panier.',
  'Start Shopping': 'Commencer mes achats',
  'PROCEED TO CHECKOUT': 'Passer au paiement',
  'Promo code': 'Code promotionnel',
  Apply: 'Appliquer',
  'Shipping (France):': 'Livraison (France) :',
  'Order Summary (': 'Récapitulatif de commande (',
  'Qty:': 'Qté :',
  'Size:': 'Taille :',
  'Color:': 'Couleur :',
  Remove: 'Supprimer',
  'Remove item': 'Supprimer l’article',
  'Your wishlist is empty': 'Votre liste de favoris est vide',
  'Save your favorite items by clicking the heart icon on product cards.':
    'Ajoutez des articles à vos favoris en cliquant sur le cœur des fiches produit.',
  'Search products (e.g. Hoodie, Cap, Jacket, T-Shirt)...':
    'Rechercher des produits (ex. sweat, casquette, veste, tee-shirt)…',
  'No products found matching "': 'Aucun produit ne correspond à « ',
  'We Create': 'Nous créons',
  'OUR ONE VISION': 'Notre vision',
  'Comfort & Quality': 'Confort et qualité',
  'Cultural Pride': 'Fierté culturelle',
  'Original Creativity': 'Créativité originale',
  'Customer-First Experience': 'Le client au cœur de nos priorités',
  'ABOUT KOMSE DESIGN': 'À propos de KOMSE DESIGN',
  'Our mission is simple:': 'Notre mission est simple :',
  "We'd love to hear from you": 'Nous serions ravis de vous lire',
  'Your Name': 'Votre nom',
  Subject: 'Objet',
  Message: 'Message',
  'Tell us about your order or request...': 'Parlez-nous de votre commande ou de votre demande…',
  'Message Sent Successfully!': 'Message envoyé avec succès !',
  'Submit': 'Envoyer',
  Cancel: 'Annuler',
  Close: 'Fermer',
  Clear: 'Effacer',
  'Contact Support': 'Contacter le service client',
  'No matching questions found': 'Aucune question correspondante',
  'Try searching for another keyword or reach out directly to our support team.':
    'Essayez un autre mot-clé ou contactez directement notre service client.',
  'Search questions (e.g. shipping, custom embroidery, sizing...)':
    'Rechercher une question (ex. livraison, broderie, taille)…',
  'Still have questions? Our support team is ready to assist.':
    'Encore des questions ? Notre équipe est là pour vous aider.',
  'Welcome back': 'Bon retour parmi nous',
  'Sign in to track orders, revisit your custom designs and check out faster.':
    'Connectez-vous pour suivre vos commandes, retrouver vos créations et payer plus rapidement.',
  'Sign In': 'Se connecter',
  'Create Account': 'Créer un compte',
  'Create an account': 'Créer un compte',
  'Continue with Google': 'Continuer avec Google',
  'or use your email': 'ou utilisez votre adresse e-mail',
  Password: 'Mot de passe',
  'Your password': 'Votre mot de passe',
  'Forgot password?': 'Mot de passe oublié ?',
  'Show password': 'Afficher le mot de passe',
  'Hide password': 'Masquer le mot de passe',
  'New to KOMSE?': 'Nouveau chez KOMSE ?',
  'Join the cultural club': 'Rejoignez le club culturel',
  'Create an account to save designs, track orders and check out faster.':
    'Créez un compte pour enregistrer vos créations, suivre vos commandes et payer plus rapidement.',
  'Please confirm your email address before signing in. Check your inbox or spam folder.':
    'Veuillez confirmer votre adresse e-mail avant de vous connecter. Vérifiez votre boîte de réception ou vos courriers indésirables.',
  'The email address or password is incorrect. Check both fields and try again.':
    'L’adresse e-mail ou le mot de passe est incorrect. Vérifiez les deux champs et réessayez.',
  'Account sections': 'Rubriques du compte',
  Orders: 'Commandes',
  Address: 'Adresse',
  Profile: 'Profil',
  'Order history': 'Historique des commandes',
  'No orders placed yet': 'Aucune commande pour le moment',
  'Track a shipment to see its live progress': 'Suivez votre colis pour voir son avancement',
  'In progress': 'En cours',
  'Track shipment': 'Suivre la livraison',
  'Tracking ID:': 'Numéro de suivi :',
  'Pending assignment': 'En attente d’attribution',
  'Sign out': 'Se déconnecter',
  'Admin dashboard': 'Tableau de bord administrateur',
  'Manage your membership preferences.': 'Gérez les préférences de votre compte.',
  'Address updated successfully!': 'Adresse mise à jour avec succès !',
  'Save address': 'Enregistrer l’adresse',
  'Upload Profile Picture': 'Importer une photo de profil',
  'Update Password': 'Modifier le mot de passe',
  'Set a new password': 'Définir un nouveau mot de passe',
  'At least 6 characters': 'Au moins 6 caractères',
  'Custom Design Studio': 'Atelier de création personnalisée',
  'CREATE YOUR CUSTOM ORDER': 'Créez votre commande personnalisée',
  'START A CUSTOM ORDER': 'Créer une commande personnalisée',
  'Choose Garment Type': 'Choisir un vêtement',
  'Choose Color': 'Choisir une couleur',
  'Choose Size': 'Choisir une taille',
  'Select Size': 'Choisir une taille',
  'Select Cultural Motif': 'Choisir un motif culturel',
  'Custom Text': 'Texte personnalisé',
  'Thread / Print Color': 'Couleur du fil / de l’impression',
  'Special Placement / Customization Notes': 'Emplacement et instructions personnalisées',
  'Upload Design': 'Importer un visuel',
  'Or Upload Your Logo/Artwork': 'Ou importez votre logo ou visuel',
  'Add Custom Item to Cart (€': 'Ajouter l’article personnalisé au panier (€',
  'Upload a PNG, JPG, WEBP, or SVG file no larger than 1 MB.':
    'Importez un fichier PNG, JPG, WEBP ou SVG de 1 Mo maximum.',
  'Custom Upload': 'Visuel personnalisé',
  Size: 'Taille',
  'Live Mockup: Our team will refine exact proportions before printing':
    'Aperçu en direct : notre équipe ajustera les proportions avant l’impression.',
  '1. Garment & Color': '1. Vêtement et couleur',
  '2. Design & Text': '2. Motif et texte',
  '3. Finalize & Order': '3. Finaliser et commander',
  'Next: Design & Text →': 'Suivant : motif et texte →',
  'File Uploaded (Click to change)': 'Fichier importé (cliquer pour modifier)',
  'Upload PNG / SVG Artwork': 'Importer un visuel PNG / SVG',
  'Embroidered Text / Name': 'Texte ou nom à broder',
  'e.g. SIERRA LEONE': 'ex. SIERRA LEONE',
  'Next: Finalize →': 'Suivant : finaliser →',
  'e.g. Please embroider the crest on the left chest and text on the back collar...':
    'ex. Broder le blason sur la poitrine gauche et le texte au dos du col…',
  Custom: 'Personnalisé',
  'Design:': 'Motif :',
  'Custom Uploaded Artwork': 'Visuel personnalisé importé',
  'Custom Text:': 'Texte personnalisé :',
  'T-Shirt': 'Tee-shirt',
  Hoodie: 'Sweat à capuche',
  Jacket: 'Veste',
  Cap: 'Casquette',
  'Onyx Black': 'Noir onyx',
  'Cream Sand': 'Sable crème',
  'Emerald Green': 'Vert émeraude',
  'Royal Navy': 'Bleu marine royal',
  'Metallic Gold': 'Or métallisé',
  'Pure White': 'Blanc pur',
  'Royal Silver': 'Argent royal',
  'Serif Gold': 'Sérif doré',
  'Sierra Crown Diamond': 'Diamant de la couronne sierra-léonaise',
  'Traditional geometric diamond weave': 'Tissage traditionnel à losanges géométriques',
  'Freetown Coastal Wave': 'Vague côtière de Freetown',
  'Abstract ripple vector emblem': 'Emblème vectoriel abstrait en forme d’ondulations',
  'Lion Mountain Crest': 'Blason du mont Lion',
  'Regal shield insignia in gold thread': 'Insigne héraldique brodé en fil doré',
  'Add to Cart': 'Ajouter au panier',
  'Select Product': 'Choisir un produit',
  'Order Received': 'Commande reçue',
  'THANK YOU FOR YOUR PURCHASE!': 'Merci pour votre achat !',
  'BACK TO STORE': 'Retour à la boutique',
  'Continue Shopping': 'Continuer mes achats',
  'Print invoice': 'Imprimer la facture',
  'Download Receipt': 'Télécharger le reçu',
  'Delivered': 'Livré',
  'Processing': 'En préparation',
  'Shipped': 'Expédié',
  'Cancelled': 'Annulé',
  'In Transit': 'En transit',
  'Preparing': 'En préparation',
  'Dispatched': 'Expédié',
  'Final Arrival': 'Livraison finale',
  'Order progress': 'Avancement de la commande',
  'Prompt: Rate Your Delivered Order': 'Évaluez votre commande livrée',
  'Submit Rating ⭐': 'Envoyer mon évaluation ⭐',
  'Thank you for rating your delivered order! Product rating updated.':
    'Merci d’avoir évalué votre commande ! La note du produit a été mise à jour.',
  'Shipping Address:': 'Adresse de livraison :',
  'Payment Status:': 'État du paiement :',
  'Paid via Stripe': 'Payé avec Stripe',
  'Total Paid:': 'Total payé :',
  'Total: €': 'Total : €',
  'Subtotal:': 'Sous-total :',
  'Shipping (': 'Livraison (',
  'Size Measurement Guide (Chest / Length in CM)': 'Guide des tailles (poitrine / longueur en cm)',
  'Materials & Care': 'Matières et entretien',
  'Description': 'Description',
  'Out of stock': 'Épuisé',
  'Currently sold out': 'Actuellement épuisé',
  'OUT OF STOCK • REQUEST REPRODUCTION': 'Épuisé • Demander une reproduction',
  'This piece is currently sold out in ready stock. Submit a':
    'Cet article est actuellement épuisé. Envoyez une',
  'Reproduction Request': 'Demande de reproduction',
  'Submit Reproduction Request to Admin': 'Envoyer la demande de reproduction',
  'Reproduction Request Submitted to Admin!': 'Demande de reproduction envoyée !',
  'Reproduction Notes (Optional)': 'Notes sur la reproduction (facultatif)',
  'Requested Size': 'Taille souhaitée',
  'Requested Color': 'Couleur souhaitée',
  'Contact Email / Phone / WhatsApp *': 'E-mail / téléphone / WhatsApp *',
  'Describe It': 'Décrivez votre demande',
  'Request ID:': 'Référence de la demande :',
  'Our studio admin has received your reproduction request for':
    'Notre équipe a reçu votre demande de reproduction pour',
  'and will contact you directly at': 'et vous contactera directement à',
  'Shipping Address': 'Adresse de livraison',
  'Billing details': 'Coordonnées de facturation',
  'Billing is same as shipping information': 'Identique à l’adresse de livraison',
  'Your order': 'Votre commande',
  'Print invoice for': 'Imprimer la facture pour',
  Invoice: 'Facture',
  'Back to Store': 'Retour à la boutique',
  '← Back': '← Retour',
  '← Back to orders': '← Retour aux commandes',
  'DOWNLOAD RECEIPT': 'Télécharger le reçu',
  'Order confirmation': 'Confirmation de commande',
  'KOMSE DESIGN • LEGAL CENTER': 'KOMSE DESIGN • Centre juridique',
  'I Understand & Close': 'J’ai compris, fermer',
  'Legal Notice (Mentions légales)': 'Mentions légales',
  'Last Updated: August 2026 • Version 2.4': 'Dernière mise à jour : août 2026 • Version 2.4',
  '1. Information We Collect': '1. Informations collectées',
  'Identity & Contact Data:': 'Identité et coordonnées :',
  'Transaction Data:': 'Données de transaction :',
  'Technical Data:': 'Données techniques :',
  '2. How We Use Your Data': '2. Utilisation de vos données',
  '3. Data Protection & Security Standards': '3. Protection et sécurité des données',
  '4. Your Rights Under GDPR': '4. Vos droits au titre du RGPD',
  '5. Contact Data Officer': '5. Contacter le délégué à la protection des données',
  '1. Scope & Acceptance': '1. Champ d’application et acceptation',
  '2. Products & Cultural Craftsmanship': '2. Produits et savoir-faire culturel',
  '3. Pricing, Taxes & Currencies': '3. Prix, taxes et devises',
  '4. Shipping & Risk of Loss': '4. Livraison et transfert des risques',
  '5. Intellectual Property': '5. Propriété intellectuelle',
  '6. Governing Law & Jurisdiction': '6. Droit applicable et juridiction',
  '7. Right of Withdrawal & Returns': '7. Droit de rétractation et retours',
  'Your personal data is encrypted and strictly protected under French Data Protection Act (Loi Informatique et Libertés) and European Regulation (EU 2016/679 - GDPR).':
    'Vos données personnelles sont chiffrées et protégées conformément à la loi française Informatique et Libertés et au règlement européen (UE 2016/679 - RGPD).',
  'GDPR & Global Privacy Standard Compliant': 'Conforme au RGPD et aux normes internationales de confidentialité',
  'When you visit KOMSE DESIGN or place an order, we collect essential information required to fulfill your purchase and provide a tailored luxury experience:':
    'Lorsque vous visitez KOMSE DESIGN ou passez commande, nous recueillons les informations nécessaires au traitement de votre achat et à la personnalisation de votre expérience :',
  'Name, shipping address, billing address, email address, and phone number.':
    'Nom, adresses de livraison et de facturation, adresse e-mail et numéro de téléphone.',
  'Details of products purchased, order values, currency selection, and delivery tracking information.':
    'Détails des produits achetés, montant des commandes, devise choisie et suivi de livraison.',
  'IP address, browser type, device information, and session cookies strictly necessary for maintaining your shopping bag and account access.':
    'Adresse IP, navigateur, informations sur l’appareil et cookies de session nécessaires au panier et à l’accès au compte.',
  'We process your personal information exclusively for legitimate business purposes:':
    'Nous traitons vos données personnelles uniquement pour des raisons commerciales légitimes :',
  'Sending order confirmations and shipping updates by email.': 'Envoi par e-mail des confirmations de commande et des informations de livraison.',
  'Sending newsletter updates (only when you explicitly opt in).':
    'Envoi de la newsletter uniquement si vous y consentez explicitement.',
  'Processing secure payments through Stripe (PCI-DSS compliant). We never see or store your card details.':
    'Traitement sécurisé des paiements par Stripe (conforme PCI-DSS). Nous ne voyons ni ne stockons vos données de carte.',
  'We use these service providers to run the store: Stripe (payments), Supabase (accounts and order database), Resend (order emails), Hostinger (website hosting) and Google Fonts (typography).':
    'Nous utilisons Stripe (paiements), Supabase (comptes et commandes), Resend (e-mails), Hostinger (hébergement) et Google Fonts (typographie).',
  'You maintain full control over your personal data at all times. You have the right to:':
    'Vous gardez le contrôle de vos données personnelles et avez le droit de :',
  'Request access to a full export of your stored personal data.':
    'Demander une copie complète de vos données personnelles enregistrées.',
  'Request immediate correction or erasure ("Right to be Forgotten") of your records.':
    'Demander la rectification ou la suppression de vos données (« droit à l’oubli »).',
  'Withdraw consent for marketing communications at any time via one-click unsubscribe links.':
    'Retirer à tout moment votre consentement aux communications marketing grâce au lien de désabonnement.',
  'You may also lodge a complaint with the CNIL (www.cnil.fr), the French data protection authority.':
    'Vous pouvez également déposer une plainte auprès de la CNIL (www.cnil.fr), l’autorité française de protection des données.',
  'For any privacy inquiries or to exercise your statutory rights, contact our Data Protection Officer directly:':
    'Pour toute question relative à la confidentialité ou pour exercer vos droits, contactez directement notre délégué à la protection des données :',
  'These Terms and Conditions govern all sales and services provided by KOMSE DESIGN via our official website. By placing an order, you agree without reservation to these terms.':
    'Les présentes conditions régissent les ventes et services de KOMSE DESIGN sur son site officiel. Toute commande implique leur acceptation sans réserve.',
  'All prices are set and charged in euros (EUR) and include French VAT where applicable. Prices shown in other currencies (USD, GBP, NLE) are indicative conversions only. Shipping costs depend on the delivery country and are shown before payment. Orders delivered outside the EU may be subject to local import duties paid by the recipient.':
    'Les prix sont fixés et facturés en euros (EUR), TVA française incluse le cas échéant. Les autres devises (USD, GBP, NLE) sont indicatives. Les frais de livraison dépendent du pays et sont affichés avant paiement. Les commandes hors UE peuvent être soumises à des droits d’importation à la charge du destinataire.',
  'Orders ship from our studio in Montigny-lès-Metz, France, with tracking, via our courier and postal partners. Risk of loss passes to the customer upon verified physical delivery to the designated shipping address.':
    'Les commandes sont expédiées depuis notre atelier à Montigny-lès-Metz, en France, avec suivi. Le risque de perte est transféré au client après confirmation de la livraison à l’adresse indiquée.',
  'All trademarks, logos, cultural crest designs, brand imagery, and text content are the exclusive intellectual property of KOMSE DESIGN. Unauthorized copying or redistribution is strictly prohibited.':
    'Les marques, logos, motifs culturels, visuels et textes sont la propriété exclusive de KOMSE DESIGN. Toute reproduction ou redistribution non autorisée est strictement interdite.',
  'These terms are governed by French law. Before any legal action, please contact us at':
    'Les présentes conditions sont régies par le droit français. Avant toute action en justice, contactez-nous à',
  'You have 14 days from the day you receive your order to withdraw from your purchase, without giving any reason. To do so, email':
    'Vous disposez de 14 jours à compter de la réception pour vous rétracter sans motif. Pour exercer ce droit, écrivez à',
  'with your order number, then return the unworn items with their tags within 14 days of telling us. We refund the price of the items and the standard delivery cost within 14 days of receiving them back, using your original payment method. Return shipping costs are paid by the customer unless the item is faulty or not as described.':
    'avec votre numéro de commande, puis retournez les articles non portés avec leurs étiquettes dans les 14 jours suivant votre demande. Nous remboursons les articles et la livraison standard dans les 14 jours suivant leur réception, par le moyen de paiement initial. Les frais de retour sont à la charge du client, sauf article défectueux ou non conforme.',
  'The withdrawal right does not apply to made-to-order or personalised items (for example custom embroidery), unless they are faulty. All items are covered by the legal guarantee of conformity.':
    'Le droit de rétractation ne s’applique pas aux articles fabriqués sur commande ou personnalisés (par exemple avec une broderie), sauf s’ils sont défectueux. Tous les articles bénéficient de la garantie légale de conformité.',
  'PRIVACY POLICY & DATA PROTECTION': 'POLITIQUE DE CONFIDENTIALITÉ ET PROTECTION DES DONNÉES',
  'TERMS & CONDITIONS OF SERVICE': 'CONDITIONS GÉNÉRALES DE SERVICE',
  'Processing, packaging, and dispatching your orders via our courier and postal partners.':
    'Traitement, emballage et expédition de vos commandes par nos partenaires de livraison.',
  'We implement robust technical and organizational security measures, including 256-bit SSL encryption, restricted administrative access, and secure tokenization of payment data. We never sell, rent, or commercialize your personal data to third-party advertisers.':
    'Nous appliquons des mesures de sécurité techniques et organisationnelles rigoureuses, notamment le chiffrement SSL 256 bits, un accès administratif restreint et la tokenisation sécurisée des données de paiement. Nous ne vendons, ne louons ni ne commercialisons jamais vos données personnelles auprès d’annonceurs tiers.',
  'Data protection': 'Protection des données',
  'Email:': 'E-mail :',
  'Address:': 'Adresse :',
  'Publisher:': 'Éditeur :',
  'Phone:': 'Téléphone :',
  'Website host:': 'Hébergeur du site :',
  'Our garments feature authentic Sierra Leonean embroidery on premium fabrics. Due to the handcrafted nature of our embroidery crests, minor unique thread variations may occur, reflecting genuine artisan craftsmanship.':
    'Nos vêtements présentent des broderies sierra-léonaises authentiques sur des tissus premium. La réalisation artisanale de nos blasons peut entraîner de légères variations de fil, témoins d’un véritable savoir-faire.',
  'so we can resolve the issue amicably. As a consumer you may also use a consumer mediation service free of charge, and you keep the protection of the mandatory laws and courts of your country of residence.':
    'afin que nous puissions résoudre le problème à l’amiable. En tant que consommateur, vous pouvez également recourir gratuitement à un service de médiation. Vous conservez la protection des lois impératives et des tribunaux de votre pays de résidence.',
  'Product purchased': 'Produit acheté',
  'Your order has been confirmed.': 'Votre commande est confirmée.',
  'has been confirmed. A confirmation email and tracking link have been sent to':
    'est confirmée. Un e-mail de confirmation et un lien de suivi ont été envoyés à',
  'ORDER CONFIRMATION': 'CONFIRMATION DE COMMANDE',
  'items': 'articles',
  'REDIRECTING TO STRIPE...': 'REDIRECTION VERS STRIPE…',
  'Your payment was received. Sign in with the account you used at checkout to see your order confirmation.':
    'Votre paiement a bien été reçu. Connectez-vous avec le compte utilisé lors du paiement pour voir la confirmation de commande.',
  'is an international Sierra Leonean clothing and lifestyle brand founded in 2012, built on creativity, culture, individuality, and a passion for fashion.':
    'est une marque sierra-léonaise internationale de vêtements et d’art de vivre fondée en 2012, portée par la créativité, la culture, l’individualité et la passion de la mode.',
  'to bring Sierra Leonean culture to the world through fashion.':
    'faire découvrir la culture sierra-léonaise au monde par la mode.',
  'We design and create comfortable, flexible, authentic, and affordable streetwear and accessories for all genders, body types, and personal styles. Every piece is thoughtfully developed with attention to detail, combining contemporary streetwear aesthetics with elements inspired by Sierra Leonean identity, heritage, and culture.':
    'Nous concevons des vêtements streetwear et des accessoires confortables, authentiques et abordables, adaptés à tous les genres, toutes les morphologies et tous les styles. Chaque pièce est pensée dans les moindres détails et associe l’esthétique du streetwear contemporain à l’identité, au patrimoine et à la culture sierra-léonais.',
  'At Komse Design, we believe fashion is more than what you wear—it is a statement of identity, confidence, culture, and self-expression. Our goal is to create pieces that allow people to feel comfortable, look confident, and proudly express who they are wherever they are in the world.':
    'Chez Komse Design, nous pensons que la mode dépasse le vêtement : elle affirme l’identité, la confiance, la culture et l’expression de soi. Nous créons des pièces qui permettent à chacun de se sentir bien, d’avoir confiance en soi et d’exprimer fièrement qui il est, partout dans le monde.',
  'Since 2012, Komse Design has continued to grow through original ideas, creative designs, quality, and a strong connection with our customers. We are committed to building a brand that represents Sierra Leone with pride while creating fashion that speaks to an international audience.':
    'Depuis 2012, Komse Design évolue grâce à des idées originales, des créations inventives, la qualité et un lien fort avec sa clientèle. Nous nous engageons à représenter fièrement la Sierra Leone et à créer une mode qui s’adresse au monde entier.',
  'Our customers are at the heart of everything we do. We strive to provide a professional, reliable, welcoming, and customer-focused experience, from the first interaction to the moment our products reach you.':
    'Nos clients sont au cœur de tout ce que nous faisons. Nous nous efforçons d’offrir une expérience professionnelle, fiable, accueillante et centrée sur le client, du premier contact jusqu’à la réception de nos produits.',
  'Founded in 2012 with innovative designs and custom details.':
    'Fondée en 2012 autour de créations innovantes et de détails personnalisés.',
  'Global Heritage': 'Patrimoine universel',
  'Bringing authentic Sierra Leonean identity to global street culture.':
    'Faire rayonner l’identité sierra-léonaise dans la culture street mondiale.',
  'Flexible, comfortable, and affordable apparel for all styles.':
    'Des vêtements souples, confortables et abordables pour tous les styles.',
  'Wear your identity. Represent your culture wherever you are.':
    'Affirmez votre identité. Représentez votre culture partout où vous êtes.',
  'EXPLORE COLLECTIONS': 'DÉCOUVRIR LES COLLECTIONS',
  'EST. 2012 • INTERNATIONAL BRAND': 'Depuis 2012 • Marque internationale',
  '"We are not just creating clothes. We are creating culture. We are creating identity. We are creating a movement."':
    '« Nous ne créons pas seulement des vêtements. Nous créons une culture, une identité, un mouvement. »',
  'Our customer support team will reply within 24 hours.':
    'Notre service client vous répondra sous 24 heures.',
  'Custom Order Inquiry': 'Question sur une commande personnalisée',
  'Corporate Uniform Quote': 'Devis pour des uniformes professionnels',
  'Shipping & Tracking Question': 'Question sur la livraison et le suivi',
  'Wholesale & Retail Collaboration': 'Partenariat de vente en gros ou au détail',
  'Socials:': 'Réseaux :',
  'WhatsApp Chat': 'Discuter sur WhatsApp',
  'Sending...': 'Envoi en cours…',
  'Send Message': 'Envoyer le message',
  'Email service is not configured.': 'Le service e-mail n’est pas configuré.',
  'Quantity:': 'Quantité :',
  'directly to our studio admin. Our tailoring team will reproduce this exact piece for you on demand.':
    'directement à notre atelier. Notre équipe de confection reproduira cette pièce à la demande.',
  'e.g., customer@example.com or +232 76 123 456': 'ex. client@example.com ou +232 76 123 456',
  'e.g., Need 2 pieces, specific delivery timeline...':
    'ex. 2 pièces, délai de livraison souhaité…',
  'Save to Wishlist': 'Enregistrer dans les favoris',
  'Free delivery in France over €100': 'Livraison gratuite en France dès 100 €',
  'Stars': 'étoiles',
  'You rated this delivered order': 'Vous avez évalué cette commande livrée :',
  'Delivered Item': 'Article livré',
  'Write a quick review comment (e.g. Exceptional fit and luxury finish!)...':
    'Rédigez un bref commentaire (ex. coupe exceptionnelle et finitions luxueuses)…',
  'Please wait': 'Veuillez patienter',
  'seconds before requesting another reset email.':
    'secondes avant de demander un nouvel e-mail de réinitialisation.',
  'Unable to send the reset email:': 'Impossible d’envoyer l’e-mail de réinitialisation :',
  'Unable to continue with Google:': 'Impossible de continuer avec Google :',
  'My orders': 'Mes commandes',
  'Delivery address': 'Adresse de livraison',
  Member: 'Membre',
  'Member since': 'Membre depuis',
  'Reset your password': 'Réinitialiser votre mot de passe',
  'My Account': 'Mon compte',
  'Back to orders': 'Retour aux commandes',
  'ORDER TRACKER': 'SUIVI DE COMMANDE',
  'OFFICIAL SHIPMENT': 'EXPÉDITION OFFICIELLE',
  'Placed on': 'Commandée le',
  'Tracking Number': 'Numéro de suivi',
  'Copy Tracking Number': 'Copier le numéro de suivi',
  Copied: 'Copié',
  Copy: 'Copier',
  Carrier: 'Transporteur',
  'Assigned when shipped': 'Attribué lors de l’expédition',
  'Track with carrier': 'Suivre chez le transporteur',
  'Delivery Status Stepper': 'Étapes de livraison',
  Confirmed: 'Confirmée',
  Paid: 'Payée',
  'In our studio': 'Dans notre atelier',
  'Package Contents': 'Contenu du colis',
  'WhatsApp Delivery Support': 'Assistance livraison sur WhatsApp',
  'Total spent': 'Total dépensé',
  'Explore our cultural collections or create a custom order design.':
    'Découvrez nos collections culturelles ou créez un modèle personnalisé.',
  'Ships from': 'Expédié depuis',
  Delete: 'Supprimer',
  'Order cancelled': 'Commande annulée',
  'This order was cancelled. Contact support if you have any questions.':
    'Cette commande a été annulée. Contactez le service client si vous avez des questions.',
  'Your order has been delivered. Enjoy your KOMSE pieces!':
    'Votre commande a été livrée. Profitez de vos articles KOMSE !',
  'Payment received and order confirmed.': 'Paiement reçu et commande confirmée.',
  'Preparing your order': 'Préparation de votre commande',
  'Order placed': 'Commande passée',
  'Handed to': 'Remis à',
  'with tracking number': 'avec le numéro de suivi',
  'Use "Track with carrier" for live delivery updates.':
    'Utilisez « Suivre chez le transporteur » pour consulter le suivi en temps réel.',
  'Your order is on its way. The tracking number will appear here once assigned.':
    'Votre commande est en route. Le numéro de suivi apparaîtra ici dès qu’il sera attribué.',
  'Your pieces are being prepared and packed at our studio in':
    'Vos articles sont préparés et emballés dans notre atelier à',
  'Delete Order?': 'Supprimer la commande ?',
  'Are you sure you want to delete order': 'Voulez-vous vraiment supprimer la commande',
  'This action cannot be undone.': 'Cette action est irréversible.',
  'Delete Order': 'Supprimer la commande',
  'Signed in as': 'Connecté en tant que',
  'Account access': 'Accès au compte',
  'Redirecting to Google…': 'Redirection vers Google…',
  'Choose a new password for your KOMSE account.':
    'Choisissez un nouveau mot de passe pour votre compte KOMSE.',
  'New Password': 'Nouveau mot de passe',
  'Back to Sign In': 'Retour à la connexion',
  'Resend in': 'Renvoyer dans',
  'Full Name': 'Nom complet',
  'Your full name': 'Votre nom complet',
  optional: 'facultatif',
  'By creating an account, you agree to the KOMSE DESIGN Terms of Service and Privacy Policy.':
    'En créant un compte, vous acceptez les conditions d’utilisation et la politique de confidentialité de KOMSE DESIGN.',
  'Quick Demo Login (localhost only)': 'Connexion démo rapide (localhost uniquement)',
  'Complete your shipping details below to continue to secure checkout.':
    'Complétez vos coordonnées de livraison ci-dessous pour continuer vers le paiement sécurisé.',
  'Shipping address': 'Adresse de livraison',
  'Used for automatic express checkout.': 'Utilisée pour accélérer le paiement.',
  Country: 'Pays',
  'PNG, JPG, or WEBP up to 5 MB': 'PNG, JPG ou WEBP, jusqu’à 5 Mo',
  Phone: 'Téléphone',
  'Security Status': 'État de sécurité',
  'Verified User': 'Utilisateur vérifié',
  'Please choose an image smaller than 5 MB.': 'Veuillez choisir une image de moins de 5 Mo.',
  'Unable to create avatar URL.': 'Impossible de créer l’URL de la photo de profil.',
  'Share your feedback on tailoring, fabric quality & fit':
    'Donnez votre avis sur la confection, la qualité du tissu et la coupe.',
  'Custom Order': 'Commande personnalisée',
  'Premium jersey material fabric': 'Tissu jersey premium',
  '3D gold embroidered crest': 'Blason brodé en fil doré 3D',
  'Breathable and durable': 'Respirant et résistant',
  'Sustainable production': 'Fabrication durable',
  'Premium Baseball material fabric': 'Tissu baseball premium',
  'DTF Printed Logo': 'Logo imprimé en DTF',
  'Adjustable snapback': 'Fermeture snapback réglable',
  'Unisex fit': 'Coupe unisexe',
  '80% cotton twill': 'Sergé 100 % coton',
  'Curved bill': 'Visière incurvée',
  'Premium denim construction': 'Confection en denim premium',
  'Cultural embroidery details': 'Détails de broderie culturelle',
  'Reinforced seams': 'Coutures renforcées',
  'Includes matching pants': 'Pantalon assorti inclus',
  'Multiple pockets': 'Plusieurs poches',
  'Premium Taffeta construction': 'Confection en taffetas premium',
  'Premium overall material fabric': 'Tissu premium pour salopette',
  'Lightweight breathable jersey fabric': 'Tissu jersey léger et respirant',
  'Relaxed athletic fit': 'Coupe sportive décontractée',
  'Distinctive 232 chest detailing': 'Détail distinctif 232 sur la poitrine',
  'Machine washable, colorfast print': 'Lavable en machine, imprimé résistant aux couleurs',
  'Heavyweight breathable sweater fabric': 'Tissu de pull épais et respirant',
  'Distinctive Sierra Leone Map chest detailing': 'Carte de la Sierra Leone distinctive sur la poitrine',
  'The KOMSE Love & Loyalty Jersey is a premium cotton t-shirt featuring 3D gold embroidered crest and cultural motifs. Designed for comfort and style, it represents pride in heritage while offering a modern streetwear aesthetic.':
    'Le maillot Love & Loyalty de KOMSE est un tee-shirt en coton premium orné d’un blason brodé en fil doré 3D et de motifs culturels. Conçu pour le confort et le style, il célèbre le patrimoine avec une esthétique streetwear moderne.',
  'KOMSE 66 Independence Jersey is a premium cotton t-shirt featuring 3D gold embroidered crest and cultural motifs. Designed for comfort and style, it represents pride in heritage while offering a modern streetwear aesthetic.':
    'Le maillot 66 Independence de KOMSE est un tee-shirt en coton premium orné d’un blason brodé en fil doré 3D et de motifs culturels. Conçu pour le confort et le style, il célèbre le patrimoine avec une esthétique streetwear moderne.',
  'The KOMSE OverSize Mesh Baseball Shirt is a premium cotton t-shirt featuring 3D gold embroidered crest and cultural motifs. Designed for comfort and style, it represents pride in heritage while offering a modern streetwear aesthetic.':
    'Le maillot de baseball oversize en mesh de KOMSE est un tee-shirt en coton premium orné d’un blason brodé en fil doré 3D et de motifs culturels. Conçu pour le confort et le style, il célèbre le patrimoine avec une esthétique streetwear moderne.',
  'The KOMSE Signature Cap features High Quality DTF Printed Logo with adjustable snapback closure. Perfect for any occasion, whether casual or stylish.':
    'La casquette Signature KOMSE arbore un logo DTF de haute qualité et une fermeture snapback réglable. Elle est parfaite en toute occasion, décontractée ou habillée.',
  ' KOMSE Design Unisex Visor Cap features High Quality DTF Printed Logo with adjustable snapback closure. Perfect for any occasion, whether casual or stylish.':
    'La visière unisexe KOMSE Design arbore un logo DTF de haute qualité et une fermeture snapback réglable. Elle est parfaite en toute occasion, décontractée ou habillée.',
  'The KOMSE Heritage Denim Jacket & Pants Set is a premium denim ensemble featuring cultural embroidery details and reinforced seams. Designed for durability and style, it represents pride in heritage while offering a modern streetwear aesthetic.':
    'L’ensemble veste et pantalon en denim Heritage de KOMSE est une tenue premium ornée de broderies culturelles et de coutures renforcées. Durable et stylé, il célèbre le patrimoine dans une esthétique streetwear moderne.',
  'The KOMSE Unisex Taffeta Tracksuit is a premium tracksuit featuring cultural embroidery details and reinforced seams. Designed for durability and style, it represents pride in heritage while offering a modern streetwear aesthetic.':
    'Le survêtement unisexe en taffetas KOMSE est une tenue premium ornée de broderies culturelles et de coutures renforcées. Durable et stylé, il célèbre le patrimoine dans une esthétique streetwear moderne.',
  'KOMSE Unisex Green White Blue Overall is a premium cotton overall featuring 3D gold embroidered crest and cultural motifs. Designed for comfort and style, it represents pride in heritage while offering a modern streetwear aesthetic.':
    'La salopette unisexe verte, blanche et bleue KOMSE est en coton premium, ornée d’un blason brodé en fil doré 3D et de motifs culturels. Confortable et stylée, elle célèbre le patrimoine dans une esthétique streetwear moderne.',
  'Step into bold streetwear with the KOMSE 232 Baseball Jersey, a statement piece that blends classic athletic style with contemporary Sierra Leonean identity. Crafted from lightweight, breathable jersey fabric, it delivers a comfortable relaxed fit while featuring distinctive 232 detailing that gives the design its signature character.':
    'Affirmez votre style streetwear avec le maillot de baseball KOMSE 232, une pièce forte mêlant style sportif classique et identité sierra-léonaise contemporaine. Son jersey léger et respirant offre une coupe décontractée confortable, rehaussée du détail 232 emblématique.',
  'Step into bold streetwear with the KOMSE Unisex Turtleneck Sweater, a statement piece that blends classic athletic style with contemporary Sierra Leonean identity. Crafted from heavyweight, breathable sweater fabric, it delivers a comfortable relaxed fit while featuring distinctive Sierra Leone Map detailing that gives the design its signature character.':
    'Affirmez votre style streetwear avec le col roulé unisexe KOMSE, une pièce forte mêlant style sportif classique et identité sierra-léonaise contemporaine. Son tissu épais et respirant offre une coupe décontractée confortable, rehaussée d’une carte de la Sierra Leone distinctive.',
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const getInitialLanguage = (): Language => {
  try {
    const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (savedLanguage === 'en' || savedLanguage === 'fr') return savedLanguage;
  } catch (error) {
    console.warn('Saved language preference could not be read:', error);
  }

  const browserLanguages = [navigator.language, ...navigator.languages].filter(Boolean);
  return browserLanguages.some((language) => language.toLowerCase().startsWith('fr')) ? 'fr' : 'en';
};

export const LanguageProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = (nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    } catch (error) {
      console.warn('Language preference could not be saved:', error);
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (text) => language === 'fr' ? frenchTranslations[text] || text : text,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider.');
  return context;
};
