package com.thuongmaidientu.controller.admin;

import java.util.Date;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.thuongmaidientu.dto.CommentProductDTO;
import com.thuongmaidientu.dto.CommentArticleDTO;
import com.thuongmaidientu.dto.UserDTO;
import com.thuongmaidientu.service.CommentProductService;
import com.thuongmaidientu.service.CommentArticleService;

import jakarta.servlet.http.HttpSession;

@Controller("commentArticleOfController")
public class CommentArticlesController {

	@Autowired
	private CommentArticleService commentArticleService;

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(value = "/quan-tri/QuanlicommentArticles_controller/api", params = "page")
	@ResponseBody
	public ResponseEntity<PageImpl<CommentArticleDTO>> getAdminArticleComments(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String keyword,
			@RequestParam(required = false) Integer rating,
			@RequestParam(required = false) Integer status) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Order.desc("id")));
		List<CommentArticleDTO> items;
		int total;
		if (keyword != null && !keyword.isBlank()) {
			String query = keyword.trim().toLowerCase();
			List<CommentArticleDTO> filtered = commentArticleService.selectAll().stream()
					.filter(item -> (item.getContent() != null && item.getContent().toLowerCase().contains(query)
							|| item.getNameClient() != null && item.getNameClient().toLowerCase().contains(query)
							|| item.getNameArticle() != null && item.getNameArticle().toLowerCase().contains(query))
							&& (rating == null || item.getRating() != null && item.getRating().intValue() == rating)
							&& (status == null || status.equals(item.getFeedback())))
					.toList();
			total = filtered.size();
			items = filtered.stream().skip((long) page * size).limit(size).toList();
		} else if (rating != null || status != null) {
			items = commentArticleService.findAllByRateAndStatus(rating, status, pageable);
			total = commentArticleService.getTotalItemByRateAndStatus(rating, status);
		} else {
			items = commentArticleService.findAll(pageable);
			total = commentArticleService.getTotalItem();
		}
		return ResponseEntity.ok(new PageImpl<>(items, pageable, total));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/quan-tri/QuanlicommentArticles_controller/api/{id}")
	@ResponseBody
	public ResponseEntity<CommentArticleDTO> getAdminArticleComment(@PathVariable int id) {
		CommentArticleDTO comment = commentArticleService.findById(id);
		return comment == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(comment);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/quan-tri/QuanlicommentArticles_controller/api/{id}/reply")
	@ResponseBody
	public ResponseEntity<Map<String, String>> replyToArticleComment(
			@PathVariable int id, @RequestBody Map<String, String> request, Authentication authentication) {
		String reply = request == null ? null : request.get("contentFeedback");
		if (reply == null || reply.isBlank() || reply.trim().length() > 255) {
			return ResponseEntity.badRequest().body(Map.of(
					"message", "Nội dung phản hồi bắt buộc và không được vượt quá 255 ký tự."));
		}
		if (commentArticleService.findById(id) == null) return ResponseEntity.notFound().build();
		CommentArticleDTO dto = new CommentArticleDTO();
		dto.setId((long) id);
		dto.setFeedback(1);
		dto.setContentFeedback(reply.trim());
		dto.setNhanVien(authentication.getName());
		dto.setNgayPhanHoi(new Date());
		commentArticleService.updateFeeback(dto);
		return ResponseEntity.ok(Map.of("message", "Đã gửi phản hồi."));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/quan-tri/QuanlicommentArticles_controller/api/{id}")
	@ResponseBody
	public ResponseEntity<Map<String, String>> deleteAdminArticleComment(@PathVariable int id) {
		if (commentArticleService.findById(id) == null) return ResponseEntity.notFound().build();
		commentArticleService.delete(id);
		return ResponseEntity.ok(Map.of("message", "Đã xóa bình luận."));
	}

	@RequestMapping(value = "/quan-tri/QuanlicommentArticles_controller/danh-sach", method = RequestMethod.GET)
	public ModelAndView showlist(@ModelAttribute("model") CommentArticleDTO model,
			@RequestParam(value = "page", defaultValue = "1") int page,
			@RequestParam(value = "limit", defaultValue = "7") int limit,
			@RequestParam(value = "rateFilter", required = false) Integer rateFilter,
			@RequestParam(value = "statusFilter", required = false) Integer statusFilter,
			@ModelAttribute("message") String message) {

		ModelAndView mav = new ModelAndView("admin/blog/comment_articles");

		model.setPage(page);
		model.setLimit(limit);

		Pageable pageable = PageRequest.of(page - 1, limit, Sort.by(Sort.Order.asc("id")));

		List<CommentArticleDTO> list;
		int totalItem;

		if (rateFilter != null || statusFilter != null) {
			list = commentArticleService.findAllByRateAndStatus(rateFilter, statusFilter, pageable);
			totalItem = commentArticleService.getTotalItemByRateAndStatus(rateFilter, statusFilter);

		} else {
			list = commentArticleService.findAll(pageable);
			totalItem = commentArticleService.getTotalItem();
		}

		if (rateFilter == null && statusFilter == null) {
			list = commentArticleService.findAll(pageable);
			totalItem = commentArticleService.getTotalItem();
		}

		model.setListResult(list);
		model.setTotalItem(totalItem);
		model.setTotalPage((int) Math.ceil((double) model.getTotalItem() / model.getLimit()));

		mav.addObject("model", model);
		mav.addObject("page", page);
		if (message != null && !message.isEmpty()) {
			mav.addObject("message", message);
		}
		mav.addObject("rateFilter", rateFilter);
		mav.addObject("statusFilter", statusFilter);
		if (statusFilter == null) {
			mav.addObject("statusFilter", null);
		}
		if (rateFilter == null) {
			mav.addObject("rateFilter", null);
		}

		return mav;
	}

	@RequestMapping(value = "/quan-tri/QuanlicommentArticles_controller/show_content/{id}", method = RequestMethod.GET)
	public ModelAndView showContent(@PathVariable("id") Integer id) {

		ModelAndView mav = new ModelAndView("admin/blog/comment_aricles_show");

		CommentArticleDTO dto = new CommentArticleDTO();
		dto = commentArticleService.findById(id);

		mav.addObject("dto", dto);
		System.out.println("Debug " + dto);

		return mav;
	}

	@RequestMapping(value = "/quan-tri/QuanlicommentArticles_controller/show_content/{id}", method = RequestMethod.POST)
	public ModelAndView reviewHandle(@PathVariable("id") Integer id,
			@RequestParam(value = "feeback_content", defaultValue = "", required = true) String feeback_content,
			RedirectAttributes redirectAttributes, HttpSession session) {

		CommentArticleDTO dto = new CommentArticleDTO();
		dto.setId((long) id);
		dto.setFeedback(1);
		dto.setContentFeedback(feeback_content);
		UserDTO user = (UserDTO) session.getAttribute("user");
		if (user == null) {
			return new ModelAndView("redirect:/dang-nhap"); // chưa đăng nhập
		}else {
			dto.setNhanVien(user.getName());
		}

		Date today = new Date();

		dto.setNgayPhanHoi(today);
		

		commentArticleService.updateFeeback(dto);

		redirectAttributes.addFlashAttribute("message", "Phản hồi bình luận thành công!");

		return new ModelAndView("redirect:/quan-tri/QuanlicommentArticles_controller/danh-sach");

	}
}
