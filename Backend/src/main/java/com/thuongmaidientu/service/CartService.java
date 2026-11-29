package com.thuongmaidientu.service;

import com.thuongmaidientu.dto.CartDTO;
import com.thuongmaidientu.dto.CartItemDTO;
import com.thuongmaidientu.dto.request.CartItemRequest;
import com.thuongmaidientu.dto.response.CartResponse;

import java.util.List;

public interface CartService {

    List<CartDTO> getAllCarts();

    CartDTO updateCart(CartDTO cart);

    void updateCartItem(Integer cartId, CartItemDTO cartItemDTO);

    void deleteCart(Integer maPB);

    CartDTO getCartById(Integer id);

    Integer getNumberVersionProductInCartClient(Integer maPBSP);

    Integer getIdCartActiveByClient(Integer idClient);

    List<CartItemDTO> getCartItemDTOsByClientId(Integer clientID);

    Boolean deleteByPhienbansanphamAndClientId(Integer maPB, Integer idClient);

    Boolean updateExistProductInCartItem(Integer maPB, Integer idClient, Integer quantity);

    Integer getQuantityExistInCartByIdVersionAndClientId(Integer maPB, Integer idClient);

    CartItemDTO getCartItemDTOsByClientIdAndIdVersion(Integer clientID, Integer idVersion);

    CartItemDTO findByCartItemID(Integer cartItemID);

    Integer isExistVersionProduct(Integer cartID, Integer maPB);

    List<Integer> getListVerionProductIdByCartId(Integer cartId);

    void deleteAllCartItemByCartId(Integer cartId);

    void deleteCartItemByVersionId(Integer cartId, Integer versionId);

   
    CartResponse getOrCreateCartByEmail(String email);

    CartResponse addItemToCart(String email, CartItemRequest request);

    CartResponse updateItemQuantity(String email, Integer cartItemId, Integer soluong);

    CartResponse removeItemFromCart(String email, Integer cartItemId);

    CartResponse clearCart(String email);

    Integer countTotalItemsByEmail(String email);
}