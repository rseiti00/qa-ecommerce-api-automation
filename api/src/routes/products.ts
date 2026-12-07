import { Router } from 'express';
import { ApiError } from '../errors';
import { getStore } from '../store';
import {
  parsePositiveIntegerString,
  parseQueryInteger,
} from '../validation';

const router = Router();

router.get('/', (req, res) => {
  const search =
    typeof req.query.search === 'string'
      ? req.query.search.trim().toLowerCase()
      : '';
  const category =
    typeof req.query.category === 'string'
      ? req.query.category.trim().toLowerCase()
      : '';
  const limit = parseQueryInteger(req.query.limit, 'limit', 20, 1, 100);
  const skip = parseQueryInteger(req.query.skip, 'skip', 0, 0, 10000);
  const store = getStore();

  let products = [...store.products.values()].sort(
    (left, right) => left.id - right.id
  );

  if (category) {
    products = products.filter(
      (product) => product.category.toLowerCase() === category
    );
  }

  if (search) {
    products = products.filter((product) =>
      `${product.title} ${product.description} ${product.category}`
        .toLowerCase()
        .includes(search)
    );
  }

  const total = products.length;
  const page = products.slice(skip, skip + limit);

  res.json({
    products: page,
    total,
    skip,
    limit,
  });
});

router.get('/:id', (req, res) => {
  const id = parsePositiveIntegerString(req.params.id, 'id');
  const product = getStore().products.get(id);

  if (!product) {
    throw new ApiError(404, 'product_not_found', 'Produto não encontrado');
  }

  res.json(product);
});

export default router;
